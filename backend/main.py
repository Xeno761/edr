"""
APEX-EDR main backend entrypoint
- FastAPI app
- Sysmon collector
- Detection pipeline
- WebSocket broadcasting
"""

import asyncio
import logging
from datetime import datetime
from typing import List
from pathlib import Path

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from storage.database import DatabaseManager
from storage.models import Event, Alert, AttackChain
from collectors.sysmon_collector import SysmonCollector
from collectors.security_collector import SecurityLogCollector
from detection.rule_engine import RuleEngine
from detection.correlation_engine import CorrelationEngine
from detection.scoring_engine import ScoringEngine
from detection.attack_mapper import AttackMapper
from api.routes import router as api_router, init_routes
from utils.helpers import calculate_severity_label

logging.basicConfig(
    level=logging.WARNING,  # Only show warnings and above by default
    format="%(asctime)s [%(levelname)s] %(name)s - %(message)s",
)
# APEX-EDR loggers: INFO level so detections/alerts are always visible
for _name in ("apex-edr.main", "apex-edr.collector", "detection.rule_engine",
              "apex-edr.correlation"):
    logging.getLogger(_name).setLevel(logging.INFO)

# Silence noisy third-party loggers
for _noisy in ("watchfiles", "uvicorn.access", "rules.loader"):
    logging.getLogger(_noisy).setLevel(logging.WARNING)

logger = logging.getLogger("apex-edr.main")

app = FastAPI(title="APEX-EDR", version="1.0.0")

# CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Router: prefix /api to match frontend
app.include_router(api_router, prefix="/api")

# Globals
db: DatabaseManager | None = None
rule_engine: RuleEngine | None = None
correlation_engine: CorrelationEngine | None = None
scoring_engine: ScoringEngine | None = None
attack_mapper: AttackMapper | None = None
collector: SysmonCollector | None = None
security_collector: SecurityLogCollector | None = None
active_websockets: List[WebSocket] = []

"""
def _severity_label(score: int) -> str:
    if score >= 900:
        return "CRITICAL"
    if score >= 700:
        return "HIGH"
    if score >= 500:
        return "MEDIUM"
    if score >= 300:
        return "LOW"
    return "INFO"
"""

# ------------- WebSocket endpoint -------------

@app.websocket("/ws/live")
async def websocket_endpoint(websocket: WebSocket):
    """
    Live WebSocket feed

    Frontend connects to ws://localhost:8000/ws/live
    and expects messages:

    type: "new_event" | "new_detections"
    """
    await websocket.accept()
    active_websockets.append(websocket)
    logger.info("WebSocket client connected")

    try:
        while True:
            # We don't expect messages from client; keep connection alive
            await websocket.receive_text()
    except WebSocketDisconnect:
        logger.info("WebSocket client disconnected")
        if websocket in active_websockets:
            active_websockets.remove(websocket)


async def broadcast_event(event_dict: dict) -> None:
    """Broadcast raw event to all WebSocket clients"""
    if not active_websockets:
        return

    # Broadcast all events to ensure frontend gets live updates
    # Let the frontend filter/handle high volume if needed
    event_type = event_dict.get("event_type", "")

    def _truncate_raw(raw: dict, max_len: int = 2000) -> dict:
        trimmed = {}
        for k, v in raw.items():
            if isinstance(v, str) and len(v) > max_len:
                trimmed[k] = v[:max_len] + "..."
            else:
                trimmed[k] = v
        return trimmed

    raw = _truncate_raw(event_dict.get("raw_data", {}))

    message = {
        "type": "new_event",
        "event": {
            "timestamp": event_dict["timestamp"],
            "event_id": event_dict["event_id"],
            "event_type": event_dict["event_type"],
            "computer": event_dict["computer"],
            "process_name": event_dict.get("process_name"),
            "command_line": event_dict.get("command_line"),
            "parent_process_name": event_dict.get("parent_process_name"),
            "user": event_dict.get("user"),
            "raw_data": raw,
        },
    }

    disconnected = []
    for ws in active_websockets:
        try:
            await ws.send_json(message)
        except Exception:
            disconnected.append(ws)

    for ws in disconnected:
        active_websockets.remove(ws)

async def broadcast_detections(
    alerts: List[Alert], chains: List[AttackChain] | None
) -> None:
    """Broadcast detections and chains to all WebSocket clients"""
    if not active_websockets:
        return

    message = {
        "type": "new_detections",
        "detections": [a.dict() for a in alerts],
        "chains": [c.dict() for c in (chains or [])],
    }

    disconnected: List[WebSocket] = []
    for ws in active_websockets:
        try:
            await ws.send_json(message)
        except Exception:
            disconnected.append(ws)

    for ws in disconnected:
        if ws in active_websockets:
            active_websockets.remove(ws)


# ------------- Event processing pipeline -------------

async def process_event(event_dict: dict) -> None:
    """
    Core pipeline:
    Sysmon event -> DB -> RuleEngine -> ScoringEngine -> AttackMapper -> Correlation -> WS
    """
    global db, rule_engine, correlation_engine, scoring_engine, attack_mapper

    # Log all events for debugging
    event_type = event_dict.get("event_type", "")
    logger.debug(f"Processing event: {event_dict.get('event_id')} - {event_type}")

    try:
        # 1) Persist event
        event = Event(
            timestamp=event_dict["timestamp"],
            event_id=event_dict["event_id"],
            event_type=event_dict["event_type"],
            computer=event_dict["computer"],
            process_name=event_dict.get("process_name"),
            command_line=event_dict.get("command_line"),
            parent_process_name=event_dict.get("parent_process_name"),
            user=event_dict.get("user"),
            raw_data=event_dict["raw_data"],
        )
        event_id = db.save_event(event)

        # 2) Broadcast raw event (drives EventStream in frontend)
        await broadcast_event(event_dict)

        # 3) Rule-based detection
        detections: List[Alert] = rule_engine.evaluate_event(event_dict)

        if not detections:
            return

        logger.info(f"{len(detections)} detection(s) for event {event_id}")

        enriched_alerts: List[Alert] = []

        for alert in detections:
            # Dynamic scoring
            context = {
                "recent_alerts": db.get_recent_alerts(limit=20),
                "time_of_day": datetime.now().hour,
                "day_of_week": datetime.now().weekday(),
            }

            original_score = alert.severity
            alert.severity = scoring_engine.calculate_score(alert, context)
            alert.severity_label = calculate_severity_label(alert.severity)

            # MITRE enrichment
            enriched = attack_mapper.enrich(alert.dict())
            if "mitre_url" in enriched:
                alert.raw_event["mitre_url"] = enriched["mitre_url"]
            if "data_sources" in enriched:
                alert.raw_event["data_sources"] = enriched["data_sources"]
            if "mitigations" in enriched:
                alert.raw_event["mitigations"] = enriched["mitigations"]

            # Link to event and persist
            alert.event_id = event_id
            alert_id = db.save_alert(alert)
            alert.id = alert_id

            logger.info(
                f"Alert {alert.rule_id} {alert.rule_name} "
                f"{original_score}->{alert.severity} {alert.severity_label}"
            )

            enriched_alerts.append(alert)

        # 4) Correlation
        chains = correlation_engine.correlate(enriched_alerts)
        for chain in chains:
            chain_id = db.save_attack_chain(chain)
            chain.id = chain_id
            logger.warning(
                f"Attack chain #{chain_id}: {len(chain.techniques)} techniques, "
                f"{chain.severity_label}"
            )

        # 5) Broadcast detections + chains
        await broadcast_detections(enriched_alerts, chains)

    except Exception as e:
        logger.error(f"Error in process_event: {e}", exc_info=True)


# ------------- FastAPI lifecycle -------------

@app.on_event("startup")
async def on_startup():
    """Initialize DB, engines, routes, and collector"""
    global db, rule_engine, correlation_engine, scoring_engine, attack_mapper, collector

    logger.info("Starting APEX-EDR backend...")

    BASE_DIR = Path(__file__).resolve().parent
    DB_PATH = BASE_DIR / "apex_edr.db"

    db = DatabaseManager(str(DB_PATH))
    rule_engine = RuleEngine(rules_dir="./rules")
    correlation_engine = CorrelationEngine(time_window=600)
    scoring_engine = ScoringEngine()
    attack_mapper = AttackMapper()

    init_routes(db, rule_engine, correlation_engine)

    # Create a new event loop for the collector
    # This runs in the same asyncio event loop as FastAPI
    collector = SysmonCollector(callback=process_event, poll_interval=1)
    asyncio.create_task(collector.start())
    
    # Also collect Windows Security Log events (Event 4688 - Process Creation)
    global security_collector
    security_collector = SecurityLogCollector(callback=process_event, poll_interval=1)
    asyncio.create_task(security_collector.start())

    logger.info(f"Loaded {len(rule_engine.rules)} rules")
    logger.info("APEX-EDR backend ready.")


@app.on_event("shutdown")
async def on_shutdown():
    """Graceful shutdown"""
    global db, collector, security_collector

    if collector:
        collector.stop()
    if security_collector:
        security_collector.stop()
    if db:
        db.close()
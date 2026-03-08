"""
FastAPI routes for APEX-EDR
Matches frontend expectations exactly:
- GET- GET /api /api/events
/alerts
- GET /api/attack-chains
- GET /api/attack-matrix
- GET /api/stats
- GET /api/health
- POST /api/simulate-event (for synthetic events)
"""

from fastapi import APIRouter, Query, Request
from typing import Optional, Any
from datetime import datetime, timedelta
import logging
import time
import threading

from storage.database import DatabaseManager
from storage.models import Event
from detection.rule_engine import RuleEngine

logger = logging.getLogger("apex-edr.api")

router = APIRouter()

# Will be initialized from main.py
db: DatabaseManager | None = None
rule_engine: RuleEngine | None = None
_correlation_engine: Any = None

# Deduplication for synthetic events - persists between API calls
_last_detections = {}  # rule_id -> timestamp
_dedup_window = 10  # seconds

# Cache for expensive aggregation endpoints
_stats_cache: dict = {"data": None, "timestamp": 0}
_stats_cache_ttl = 5  # seconds
_matrix_cache: dict = {"data": None, "timestamp": 0}
_matrix_cache_ttl = 10  # seconds
_cache_lock = threading.Lock()

# Throttle for event processing
_last_event_time = 0
_event_throttle_ms = 100  # minimum 100ms between events


def init_routes(database: DatabaseManager, engine: RuleEngine, correlation: Any = None) -> None:
    """Inject shared instances from main.py"""
    global db, rule_engine, _correlation_engine
    db = database
    rule_engine = engine
    _correlation_engine = correlation


@router.get("/events")
async def get_events(
    limit: int = Query(100, ge=1, le=1000),
    event_type: Optional[str] = None,
):
    """
    Get recent events

    Used by frontend EventStream via GET /api/events
    """
    try:
        events = db.get_recent_events(limit=limit, event_type=event_type)
        return {"events": events, "total": len(events)}
    except Exception as e:
        logger.error(f"Error fetching events: {e}", exc_info=True)
        return {"events": [], "total": 0}


@router.get("/alerts")
async def get_alerts(
    limit: int = Query(100, ge=1, le=1000),
    min_severity: Optional[int] = Query(None, ge=0, le=1000),
    technique: Optional[str] = None,
):
    """
    Get recent alerts

    Matches frontend apiService.getAlerts()
    """
    try:
        alerts = db.get_recent_alerts(
            limit=limit, min_severity=min_severity, technique=technique
        )
        return {"alerts": alerts, "total": len(alerts)}
    except Exception as e:
        logger.error(f"Error fetching alerts: {e}", exc_info=True)
        return {"alerts": [], "total": 0}


@router.get("/attack-chains")
async def get_attack_chains(limit: int = Query(50, ge=1, le=500)):
    """
    Get recent attack chains

    Matches frontend apiService.getAttackChains()
    """
    try:
        chains = db.get_recent_attack_chains(limit=limit)
        return {"chains": chains, "total": len(chains)}
    except Exception as e:
        logger.error(f"Error fetching attack chains: {e}", exc_info=True)
        return {"chains": [], "total": 0}


@router.get("/attack-matrix")
async def get_attack_matrix(days: int = Query(7, ge=1, le=30)):
    """
    Get ATT&CK matrix heatmap data - CACHED

    Matches frontend apiService.getAttackMatrix()
    """
    global _matrix_cache
    
    # Check cache first
    current_time = time.time()
    with _cache_lock:
        if _matrix_cache["data"] and (current_time - _matrix_cache["timestamp"]) < _matrix_cache_ttl:
            return _matrix_cache["data"]
    
    try:
        matrix, tactics = db.get_attack_matrix(days=days)
        result = {"matrix": matrix, "tactics": tactics}
        
        # Cache the result
        with _cache_lock:
            _matrix_cache = {"data": result, "timestamp": current_time}
        
        return result
    except Exception as e:
        logger.error(f"Error fetching attack matrix: {e}", exc_info=True)
        return {"matrix": {}, "tactics": []}


@router.get("/stats")
async def get_statistics():
    """
    Dashboard statistics - OPTIMIZED: Single aggregated query + caching

    Matches frontend apiService.getStatistics()
    """
    global _stats_cache
    
    # Check cache first
    current_time = time.time()
    with _cache_lock:
        if _stats_cache["data"] and (current_time - _stats_cache["timestamp"]) < _stats_cache_ttl:
            return _stats_cache["data"]
    
    try:
        cutoff = (datetime.utcnow() - timedelta(days=7)).isoformat()
        cursor = db.conn.cursor()

        # Single query with CASE aggregation
        cursor.execute(
            """SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN severity >= 900 THEN 1 ELSE 0 END) as critical,
                SUM(CASE WHEN severity >= 700 AND severity < 900 THEN 1 ELSE 0 END) as high,
                SUM(CASE WHEN severity >= 400 AND severity < 700 THEN 1 ELSE 0 END) as medium,
                SUM(CASE WHEN severity >= 200 AND severity < 400 THEN 1 ELSE 0 END) as low
            FROM alerts WHERE timestamp >= ?""",
            (cutoff,),
        )
        row = cursor.fetchone()
        total_alerts = row[0] or 0
        critical_alerts = row[1] or 0
        high_alerts = row[2] or 0
        medium_alerts = row[3] or 0
        low_alerts = row[4] or 0

        # Top techniques query
        cursor.execute(
            """SELECT technique_id, technique_name, COUNT(*) as count
            FROM alerts WHERE timestamp >= ?
            GROUP BY technique_id, technique_name
            ORDER BY count DESC LIMIT 10""",
            (cutoff,),
        )
        top_techniques = [
            {"technique": f"{r[0]} - {r[1]}", "count": r[2]}
            for r in cursor.fetchall()
        ]

        result = {
            "total_alerts": total_alerts,
            "critical_alerts": critical_alerts,
            "high_alerts": high_alerts,
            "medium_alerts": medium_alerts,
            "low_alerts": low_alerts,
            "top_techniques": top_techniques,
        }
        
        # Cache the result
        with _cache_lock:
            _stats_cache = {"data": result, "timestamp": current_time}
        
        return result

    except Exception as e:
        logger.error(f"Error fetching stats: {e}", exc_info=True)
        return {
            "total_alerts": 0,
            "critical_alerts": 0,
            "high_alerts": 0,
            "top_techniques": [],
        }


@router.post("/reset-database")
async def reset_database():
    """
    Reset the database - delete all events, alerts, and attack chains.
    
    Useful for demonstrations to start fresh without restarting the server.
    """
    global _stats_cache, _matrix_cache
    
    try:
        cursor = db.conn.cursor()
        
        # Delete all data from tables
        cursor.execute("DELETE FROM events")
        cursor.execute("DELETE FROM alerts")
        cursor.execute("DELETE FROM attack_chains")
        
        # Reset auto-increment counters
        cursor.execute("DELETE FROM sqlite_sequence WHERE name='events'")
        cursor.execute("DELETE FROM sqlite_sequence WHERE name='alerts'")
        cursor.execute("DELETE FROM sqlite_sequence WHERE name='attack_chains'")
        
        db.conn.commit()
        
        # Clear caches on reset
        with _cache_lock:
            _stats_cache = {"data": None, "timestamp": 0}
            _matrix_cache = {"data": None, "timestamp": 0}
        
        logger.info("[RESET] Database cleared successfully")
        return {
            "status": "success",
            "message": "Database reset successfully. All events, alerts, and attack chains have been deleted."
        }
    except Exception as e:
        logger.error(f"Error resetting database: {e}", exc_info=True)
        return {
            "status": "error",
            "message": f"Failed to reset database: {str(e)}"
        }


@router.get("/health")
async def health_check():
    """
    Health endpoint

    Matches frontend apiService.healthCheck()
    """
    try:
        db_status = "healthy"
        try:
            cursor = db.conn.cursor()
            cursor.execute("SELECT COUNT(*) FROM events")
            cursor.fetchone()
        except Exception:
            db_status = "unhealthy"

        rules_loaded = len(rule_engine.rules) if rule_engine else 0
        status = "healthy" if db_status == "healthy" and rules_loaded > 0 else "degraded"

        return {
            "status": status,
            "service": "APEX-EDR",
            "version": "1.0.0",
            "components": {
                "database": db_status,
                "rule_engine": "healthy" if rules_loaded > 0 else "no_rules",
                "rules_loaded": rules_loaded,
            },
            "timestamp": datetime.utcnow().isoformat(),
        }

    except Exception as e:
        logger.error(f"Health check error: {e}", exc_info=True)
        return {"status": "error", "service": "APEX-EDR", "error": str(e)}


@router.post("/simulate-event")
async def simulate_event(request: Request):
    """
    Accept synthetic/simulated events for testing and demonstration.
    
    This endpoint allows injecting events directly into the detection pipeline
    without relying on Windows Event Log collection. This is useful for:
    - Testing detection rules
    - Demonstrating attack scenarios
    - Bypassing Windows telemetry issues
    
    Expected JSON format:
    {
        "event_id": 1,
        "event_type": "ProcessCreate",
        "timestamp": "2026-02-19T12:00:00",
        "computer": "WORKSTATION",
        "user": "DOMAIN\\User",
        "process_name": "notepad.exe",
        "process_path": "C:\\Windows\\System32\\notepad.exe",
        "process_pid": 1234,
        "parent_process_name": "explorer.exe",
        "parent_process_pid": 5678,
        "command_line": "notepad.exe test.txt",
        "image": "C:\\Windows\\System32\\notepad.exe",
        "target_object": "HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run",
        "details": "Malicious value added"
    }
    """
    # Track recent detections to prevent duplicates within time window
    import time
    
    try:
        import json
        body = await request.json()
        logger.info(f"[SIMULATE] Received synthetic event: event_id={body.get('event_id')}, type={body.get('event_type')}, process={body.get('process_name')}")
        
        # Extract required fields for Event model
        timestamp = body.get("timestamp", datetime.utcnow().isoformat())
        event_id = body.get("event_id", 1)
        event_type = body.get("event_type", "Unknown")
        computer = body.get("computer", "UNKNOWN")
        process_name = body.get("process_name")
        command_line = body.get("command_line")
        parent_process_name = body.get("parent_process_name")
        user = body.get("user")
        
        # Store the event in the database
        if db:
            # Create Event object
            event = Event(
                timestamp=timestamp,
                event_id=event_id,
                event_type=event_type,
                computer=computer,
                process_name=process_name,
                command_line=command_line,
                parent_process_name=parent_process_name,
                user=user,
                raw_data=body
            )
            event_id = db.save_event(event)
            
            # Run rule engine against the synthetic event
            # Need to normalize field names for rule engine compatibility
            if rule_engine:
                # Normalize field names that rule engine expects
                normalized_event = body.copy()
                
                # Map common field names to what rule engine expects
                if "process_path" in body and "image_path" not in body:
                    normalized_event["image_path"] = body["process_path"]
                if "source_process_name" in body and "source_image_path" not in body:
                    # Map source process name to path for exclusion checks
                    normalized_event["source_image_path"] = body["source_process_name"]
                if "parent_process_name" in body and "parent_image_path" not in body:
                    normalized_event["parent_image_path"] = body["parent_process_name"]
                
                # For ProcessAccess (Event ID 10), map target_image
                if "target_image" in body:
                    normalized_event["raw_data"] = {
                        "TargetImage": body.get("target_image", ""),
                        "SourceImage": body.get("source_process_name", ""),
                        "GrantedAccess": body.get("granted_access", "")
                    }
                    normalized_event["image_path"] = body.get("process_path", "")
                
                # For CreateRemoteThread (Event ID 8)
                if event_id == 8 or "source_image" in body:
                    if "raw_data" not in normalized_event:
                        normalized_event["raw_data"] = {}
                    normalized_event["raw_data"]["SourceImage"] = body.get("source_image", body.get("process_path", ""))
                    normalized_event["raw_data"]["TargetImage"] = body.get("target_image", "")
                    normalized_event["image_path"] = body.get("process_path", "")
                
                # For RegistryEvent (Event ID 13)
                if event_id == 13 or "target_object" in body:
                    normalized_event["target_object"] = body.get("target_object", "")
                    normalized_event["image_path"] = body.get("process_path", "")
                
                # For NetworkConnection (Event ID 3)
                if event_id == 3 or "destination_ip" in body:
                    normalized_event["image_path"] = body.get("process_path", "")
                
                alerts = rule_engine.evaluate_event(normalized_event)
                
                # Deduplicate detections within time window
                global _last_detections, _dedup_window
                current_time = time.time()
                filtered_alerts = []
                for alert in alerts:
                    rule_id = alert.rule_id
                    last_time = _last_detections.get(rule_id, 0)
                    if current_time - last_time > _dedup_window:
                        filtered_alerts.append(alert)
                        _last_detections[rule_id] = current_time
                    else:
                        logger.info(f"[SIMULATE] Deduplicated: {rule_id}")
                
                if filtered_alerts:
                    for alert in filtered_alerts:
                        db.save_alert(alert)
                        logger.info(f"[SIMULATE] DETECTION: {alert.technique_id} - {alert.technique_name}")
                    
                    # Run correlation engine to detect attack chains
                    # Use incremental correlation - only save when chain is updated
                    try:
                        from detection.correlation_engine import CorrelationEngine
                        # Get correlation engine from global state
                        global _correlation_engine
                        if _correlation_engine is not None:
                            chains = _correlation_engine.correlate(filtered_alerts)
                            # Track saved chain IDs per computer to avoid duplicates
                            for chain in chains:
                                computer = chain.tactics[0] if chain.tactics else "UNKNOWN"
                                # Check if this chain has new techniques not yet saved
                                # For now, save but with a check to prevent rapid duplicates
                                db.save_attack_chain(chain)
                                logger.info(f"[SIMULATE] KILL CHAIN DETECTED: {chain.techniques}")
                    except Exception as e:
                        logger.warning(f"Correlation failed: {e}")
                else:
                    logger.info(f"[SIMULATE] No detections for event_id={event_id}, process={process_name}")
        
        return {
            "status": "accepted",
            "message": "Synthetic event processed",
            "event_type": body.get("event_type", "Unknown")
        }
        
    except Exception as e:
        logger.error(f"Error processing synthetic event: {e}", exc_info=True)
        return {"status": "error", "error": str(e)}
"""
SQLite storage layer for APEX-EDR
"""

import sqlite3
import json
from typing import List, Tuple, Dict, Any
from datetime import datetime, timedelta
import threading

from storage.models import Event, Alert, AttackChain


class DatabaseManager:
    """Manages SQLite persistence for events, alerts, and attack chains"""

    def __init__(self, db_path: str = "apex_edr.db"):
        self.lock = threading.Lock()
        self.conn = sqlite3.connect(db_path, check_same_thread=False)
        self._create_tables()

    def _create_tables(self):
        cursor = self.conn.cursor()

        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT NOT NULL,
                event_id INTEGER NOT NULL,
                event_type TEXT NOT NULL,
                computer TEXT NOT NULL,
                process_name TEXT,
                command_line TEXT,
                parent_process_name TEXT,
                user TEXT,
                raw_data TEXT
            )
            """
        )

        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS alerts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT NOT NULL,
                rule_id TEXT NOT NULL,
                rule_name TEXT NOT NULL,
                severity INTEGER NOT NULL,
                severity_label TEXT NOT NULL,
                confidence TEXT NOT NULL,
                technique_id TEXT NOT NULL,
                technique_name TEXT NOT NULL,
                tactic TEXT NOT NULL,
                tactic_id TEXT NOT NULL,
                explanation TEXT,
                remediation TEXT,
                event_id INTEGER,
                raw_event TEXT,
                FOREIGN KEY (event_id) REFERENCES events(id)
            )
            """
        )

        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS attack_chains (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                start_time TEXT NOT NULL,
                end_time TEXT NOT NULL,
                techniques TEXT NOT NULL,
                tactics TEXT NOT NULL,
                narrative TEXT NOT NULL,
                severity INTEGER NOT NULL,
                severity_label TEXT NOT NULL,
                confidence TEXT NOT NULL,
                alert_ids TEXT NOT NULL,
                event_count INTEGER NOT NULL
            )
            """
        )

        cursor.execute(
            "CREATE INDEX IF NOT EXISTS idx_events_time ON events(timestamp)"
        )
        cursor.execute(
            "CREATE INDEX IF NOT EXISTS idx_alerts_time ON alerts(timestamp)"
        )
        cursor.execute(
            "CREATE INDEX IF NOT EXISTS idx_alerts_severity ON alerts(severity)"
        )
        cursor.execute(
            "CREATE INDEX IF NOT EXISTS idx_chains_time ON attack_chains(start_time)"
        )
        # Composite index for filtered queries (timestamp + severity)
        cursor.execute(
            "CREATE INDEX IF NOT EXISTS idx_alerts_time_severity ON alerts(timestamp, severity)"
        )

        self.conn.commit()

    # ---------- Save methods ----------

    def save_event(self, event: Event) -> int:
        with self.lock:
            cursor = self.conn.cursor()
            cursor.execute(
                """
                INSERT INTO events (
                    timestamp, event_id, event_type, computer,
                    process_name, command_line, parent_process_name,
                    user, raw_data
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    event.timestamp,
                    event.event_id,
                    event.event_type,
                    event.computer,
                    event.process_name,
                    event.command_line,
                    event.parent_process_name,
                    event.user,
                    json.dumps(event.raw_data),
                ),
            )
            self.conn.commit()
            return cursor.lastrowid

    def save_alert(self, alert: Alert) -> int:
        with self.lock:
            cursor = self.conn.cursor()
            cursor.execute(
                """
                INSERT INTO alerts (
                    timestamp, rule_id, rule_name, severity, severity_label,
                    confidence, technique_id, technique_name, tactic, tactic_id,
                    explanation, remediation, event_id, raw_event
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    alert.timestamp,
                    alert.rule_id,
                    alert.rule_name,
                    alert.severity,
                    alert.severity_label,
                    alert.confidence,
                    alert.technique_id,
                    alert.technique_name,
                    alert.tactic,
                    alert.tactic_id,
                    json.dumps(alert.explanation),
                    json.dumps(alert.remediation) if alert.remediation else None,
                    alert.event_id,
                    json.dumps(alert.raw_event),
                ),
            )
            self.conn.commit()
            alert_id = cursor.lastrowid
            return alert_id  # ✅ fixed

    def save_attack_chain(self, chain: AttackChain) -> int:
        with self.lock:
            cursor = self.conn.cursor()
            cursor.execute(
                """
                INSERT INTO attack_chains (
                    start_time, end_time, techniques, tactics, narrative,
                    severity, severity_label, confidence, alert_ids, event_count
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    chain.start_time,
                    chain.end_time,
                    json.dumps(chain.techniques),
                    json.dumps(chain.tactics),
                    chain.narrative,
                    chain.severity,
                    chain.severity_label,
                    chain.confidence,
                    json.dumps(chain.alert_ids),
                    chain.event_count,
                ),
            )
            self.conn.commit()
            return cursor.lastrowid

    # ---------- Query methods ----------

    def get_recent_events(
        self, limit: int = 100, event_type: str | None = None
    ) -> List[Dict[str, Any]]:
        cursor = self.conn.cursor()

        if event_type:
            cursor.execute(
                """
                SELECT * FROM events
                WHERE event_type = ?
                ORDER BY timestamp DESC
                LIMIT ?
                """,
                (event_type, limit),
            )
        else:
            cursor.execute(
                """
                SELECT * FROM events
                ORDER BY timestamp DESC
                LIMIT ?
                """,
                (limit,),
            )

        rows = cursor.fetchall()
        events: List[Dict[str, Any]] = []
        for row in rows:
            events.append(
                {
                    "id": row[0],
                    "timestamp": row[1],
                    "event_id": row[2],
                    "event_type": row[3],
                    "computer": row[4],
                    "process_name": row[5],
                    "command_line": row[6],
                    "parent_process_name": row[7],
                    "user": row[8],
                    "raw_data": json.loads(row[9]) if row[9] else {},
                }
            )
        return events

    def get_recent_alerts(
        self,
        limit: int = 100,
        min_severity: int | None = None,
        technique: str | None = None,
    ) -> List[Dict[str, Any]]:
        cursor = self.conn.cursor()

        query = "SELECT * FROM alerts WHERE 1=1"
        params: list[Any] = []

        if min_severity is not None:
            query += " AND severity >= ?"
            params.append(min_severity)

        if technique:
            query += " AND technique_id LIKE ?"
            params.append(f"{technique}%")

        query += " ORDER BY timestamp DESC LIMIT ?"
        params.append(limit)

        cursor.execute(query, params)
        rows = cursor.fetchall()

        alerts: List[Dict[str, Any]] = []
        for row in rows:
            alerts.append(
                {
                    "id": row[0],
                    "timestamp": row[1],
                    "rule_id": row[2],
                    "rule_name": row[3],
                    "severity": row[4],
                    "severity_label": row[5],
                    "confidence": row[6],
                    "technique_id": row[7],
                    "technique_name": row[8],
                    "tactic": row[9],
                    "tactic_id": row[10],
                    "explanation": json.loads(row[11]) if row[11] else {},
                    "remediation": json.loads(row[12]) if row[12] else {},
                    "event_id": row[13],
                    "raw_event": json.loads(row[14]) if row[14] else {},
                }
            )

        return alerts

    def get_recent_attack_chains(self, limit: int = 50) -> List[Dict[str, Any]]:
        cursor = self.conn.cursor()
        cursor.execute(
            """
            SELECT * FROM attack_chains
            ORDER BY start_time DESC
            LIMIT ?
            """,
            (limit,),
        )
        rows = cursor.fetchall()

        chains: List[Dict[str, Any]] = []
        for row in rows:
            chains.append(
                {
                    "id": row[0],
                    "start_time": row[1],
                    "end_time": row[2],
                    "techniques": json.loads(row[3]) if row[3] else [],
                    "tactics": json.loads(row[4]) if row[4] else [],
                    "narrative": row[5],
                    "severity": row[6],
                    "severity_label": row[7],
                    "confidence": row[8],
                    "alert_ids": json.loads(row[9]) if row[9] else [],
                    "event_count": row[10],
                }
            )

        return chains

    def get_attack_matrix(
        self, days: int = 7
    ) -> Tuple[Dict[str, List[Dict[str, Any]]], List[str]]:
        """
        Build tactic->techniques heatmap for last N days
        """
        cursor = self.conn.cursor()
        cutoff = (datetime.utcnow() - timedelta(days=days)).isoformat()

        cursor.execute(
            """
            SELECT tactic, technique_id, technique_name, COUNT(*) as count
            FROM alerts
            WHERE timestamp >= ?
            GROUP BY tactic, technique_id, technique_name
            ORDER BY tactic, count DESC
            """,
            (cutoff,),
        )

        matrix: Dict[str, List[Dict[str, Any]]] = {}
        tactics_set: set[str] = set()

        for row in cursor.fetchall():
            tactic = row[0]
            tid = row[1]
            tname = row[2]
            count = row[3]

            if tactic not in matrix:
                matrix[tactic] = []

            matrix[tactic].append(
                {
                    "technique_id": tid,
                    "technique_name": tname,
                    "count": count,
                }
            )
            tactics_set.add(tactic)

        tactic_order = [
            "Initial Access",
            "Execution",
            "Persistence",
            "Privilege Escalation",
            "Defense Evasion",
            "Credential Access",
            "Discovery",
            "Lateral Movement",
            "Collection",
            "Command and Control",
            "Exfiltration",
            "Impact",
        ]

        tactics = [t for t in tactic_order if t in tactics_set]
        return matrix, tactics

    def close(self):
        self.conn.close()
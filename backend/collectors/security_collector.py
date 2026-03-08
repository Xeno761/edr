"""
APEX-EDR Windows Security Log Collector

Collects Windows Security events (Process Creation, etc.) 
in addition to Sysmon events.
"""

import asyncio
import logging
import xml.etree.ElementTree as ET
from datetime import datetime
from typing import Callable, Optional, Dict, Any

logger = logging.getLogger("apex-edr.collector.security")


class SecurityLogCollector:
    """
    Collect Windows Security Log events.
    
    This complements Sysmon by capturing:
    - Event ID 4688: Process Creation
    - Event ID 4689: Process Termination
    """

    def __init__(self, callback: Callable, poll_interval: int = 1):
        self.callback = callback
        self.poll_interval = poll_interval
        self.running = False
        self.channel = "Security"
        self._baseline_record_id: Optional[int] = None
        self._highest_processed_id: int = 0
        
    async def start(self):
        """Start collecting Security events."""
        logger.info("Starting Security Log collector")
        self.running = True
        
        # Find current max RecordID to skip historical events
        self._skip_historical_events()
        
        await self._poll_events()

    def _skip_historical_events(self):
        """Skip all existing events in the log - only process new ones."""
        import win32evtlog

        try:
            handle = win32evtlog.EvtQuery(
                self.channel,
                win32evtlog.EvtQueryReverseDirection,
                "*[System[EventID=4688]]"
            )
            
            events = win32evtlog.EvtNext(handle, 10, 2000)
            
            if events:
                max_id = 0
                for event in events:
                    try:
                        xml_str = win32evtlog.EvtRender(event, win32evtlog.EvtRenderEventXml)
                        root = ET.fromstring(xml_str)
                        
                        for elem in root.iter():
                            if "}" in elem.tag:
                                elem.tag = elem.tag.split("}", 1)[1]
                        
                        system = root.find("System")
                        if system is not None:
                            rid_elem = system.find("EventRecordID")
                            if rid_elem is not None and rid_elem.text:
                                rid = int(rid_elem.text)
                                if rid > max_id:
                                    max_id = rid
                    except Exception:
                        pass
                
                if max_id > 0:
                    self._baseline_record_id = max_id
                    logger.info(f"Security Log Baseline RecordID set to {max_id}")
            
            try:
                win32evtlog.EvtClose(handle)
            except AttributeError:
                pass
                            
        except Exception as e:
            logger.warning(f"Could not skip historical security events: {e}")
            self._baseline_record_id = None

    async def _poll_events(self):
        """Poll for new Security events."""
        import win32evtlog

        while self.running:
            try:
                # Query process creation events (4688)
                handle = win32evtlog.EvtQuery(
                    self.channel,
                    win32evtlog.EvtQueryReverseDirection,
                    "*[System[EventID=4688]]"
                )

                events_to_process = []
                
                while self.running:
                    try:
                        events = win32evtlog.EvtNext(handle, 20, 500)
                        if not events:
                            break

                        for event in events:
                            try:
                                xml_str = win32evtlog.EvtRender(
                                    event,
                                    win32evtlog.EvtRenderEventXml
                                )
                                
                                record_id = self._extract_record_id(xml_str)
                                
                                # Skip historical events
                                if self._baseline_record_id and record_id <= self._baseline_record_id:
                                    continue
                                if record_id and record_id <= self._highest_processed_id:
                                    continue
                                    
                                events_to_process.append((record_id, xml_str))
                                
                            except Exception as e:
                                logger.debug(f"Security event render error: {e}")

                    except Exception:
                        break

                # Process events in chronological order
                for record_id, xml_str in reversed(events_to_process):
                    if not self.running:
                        break
                        
                    try:
                        event_dict = self._parse_security_event(xml_str)
                        if event_dict:
                            await self.callback(event_dict)
                            
                            if record_id and record_id > self._highest_processed_id:
                                self._highest_processed_id = record_id
                                
                    except Exception as e:
                        logger.debug(f"Security event parse error: {e}")

            except Exception as e:
                logger.error(f"Security polling error: {e}", exc_info=True)
                
            await asyncio.sleep(self.poll_interval)

    def _extract_record_id(self, xml_str: str) -> Optional[int]:
        """Extract EventRecordID from XML."""
        try:
            root = ET.fromstring(xml_str)
            for elem in root.iter():
                if "}" in elem.tag:
                    elem.tag = elem.tag.split("}", 1)[1]
            system = root.find("System")
            if system is not None:
                rid = system.findtext("EventRecordID")
                if rid:
                    return int(rid)
        except Exception:
            pass
        return None

    def _parse_security_event(self, xml: str) -> Optional[dict]:
        """Parse Windows Security XML."""
        try:
            root = ET.fromstring(xml)

            for elem in root.iter():
                if "}" in elem.tag:
                    elem.tag = elem.tag.split("}", 1)[1]

            system = root.find("System")
            if system is None:
                return None

            event_id = int(system.findtext("EventID", "0"))
            computer = system.findtext("Computer", "Unknown")

            time_node = system.find("TimeCreated")
            timestamp = (
                time_node.attrib.get("SystemTime")
                if time_node is not None
                else datetime.utcnow().isoformat() + "Z"
            )

            # EventData for Security events
            eventdata = root.find("EventData")
            if eventdata is None:
                return None

            raw_data: Dict[str, Any] = {}
            for data in eventdata.findall("Data"):
                name = data.attrib.get("Name")
                if name:
                    raw_data[name] = data.text or ""

            # Map Security event data to Sysmon-like format
            # Security Event 4688 fields
            process_name = raw_data.get("NewProcessName", "")
            if process_name:
                process_name = process_name.split("\\")[-1].lower()
            
            parent_name = raw_data.get("ParentProcessName", "")
            if parent_name:
                parent_name = parent_name.split("\\")[-1].lower()
            
            command_line = raw_data.get("CommandLine", "")
            new_guid = raw_data.get("NewProcessGuid", "")
            parent_guid = raw_data.get("ParentProcessGuid", "")
            process_id = raw_data.get("NewProcessId", "")
            parent_id = raw_data.get("ParentProcessId", "")
            user = raw_data.get("User", "")
            logon_id = raw_data.get("LogonId", "")

            event_dict = {
                "event_id": event_id,
                "event_type": "ProcessCreate",
                "timestamp": timestamp,
                "computer": computer,
                "raw_data": raw_data,
                "process_name": process_name,
                "image_path": raw_data.get("NewProcessName", "").lower(),
                "parent_process_name": parent_name,
                "parent_image_path": raw_data.get("ParentProcessName", "").lower(),
                "command_line": command_line,
                "integrity_level": raw_data.get("IntegrityLevel", ""),
                "user": user.split("\\")[-1] if user else "",
                "full_user": user,
            }

            return event_dict

        except Exception as e:
            logger.error(f"Security XML parse failed: {e}")
            return None

    def stop(self):
        logger.info("Stopping Security Log collector")
        self.running = False

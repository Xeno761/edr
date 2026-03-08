"""
APEX-EDR Sysmon Event Collector

Collects Sysmon events in real-time using Windows Event Log API.
Only processes events that occur AFTER the collector starts.
"""

import asyncio
import logging
import xml.etree.ElementTree as ET
from datetime import datetime
from typing import Callable, Optional, Dict, Any

logger = logging.getLogger("apex-edr.collector")


class SysmonCollector:
    """
    Collect Sysmon events in real-time.
    
    Uses EventRecordID to track position and only process NEW events
    that occur after the collector starts.
    """

    def __init__(self, callback: Callable, poll_interval: int = 1):
        self.callback = callback
        self.poll_interval = poll_interval
        self.running = False
        self.channel = "Microsoft-Windows-Sysmon/Operational"
        self._baseline_record_id: Optional[int] = None
        self._highest_processed_id: int = 0  # Track highest ID we've actually processed
        
    async def start(self):
        """Start collecting Sysmon events."""
        logger.info("Starting Sysmon collector")
        self.running = True

        # Find current max RecordID to skip historical events
        self._skip_historical_events()
        
        await self._poll_events()

    def _skip_historical_events(self):
        """Skip all existing events in the log - only process new ones."""
        import win32evtlog

        try:
            # Get the current newest event's RecordID as baseline
            # Query in reverse to get newest first, then get many events
            handle = win32evtlog.EvtQuery(
                self.channel,
                win32evtlog.EvtQueryReverseDirection,
                "*[System]"
            )
            
            # Get multiple recent events to find the actual newest RecordID
            events = win32evtlog.EvtNext(handle, 50, 2000)
            
            if events:
                max_id = 0
                for event in events:
                    try:
                        xml_str = win32evtlog.EvtRender(event, win32evtlog.EvtRenderEventXml)
                        root = ET.fromstring(xml_str)
                        
                        # Strip namespaces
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
                
                # Set the baseline to the highest ID we found
                if max_id > 0:
                    self._baseline_record_id = max_id
                    logger.info(f"Baseline RecordID set to {max_id} - will skip all events <= this ID")
            
            # Close handle manually since EvtClose may not be available
            try:
                win32evtlog.EvtClose(handle)
            except AttributeError:
                pass  # Some pywin32 versions don't have EvtClose
                            
        except Exception as e:
            logger.warning(f"Could not skip historical events: {e}")
            self._baseline_record_id = None

    async def _poll_events(self):
        """Poll for new Sysmon events."""
        import win32evtlog

        while self.running:
            try:
                # Query in reverse to get newest events first
                handle = win32evtlog.EvtQuery(
                    self.channel,
                    win32evtlog.EvtQueryReverseDirection,
                    "*[System]"
                )

                # Collect events to process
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
                                
                                # Extract RecordID for deduplication
                                record_id = self._extract_record_id(xml_str)
                                
                                # Skip if baseline is set and this is a historical event
                                # Also skip if we've already processed this ID
                                if self._baseline_record_id and record_id <= self._baseline_record_id:
                                    continue
                                if record_id and record_id <= self._highest_processed_id:
                                    continue
                                    
                                events_to_process.append((record_id, xml_str))
                                
                            except Exception as e:
                                logger.debug(f"Event render error: {e}")

                    except Exception:
                        break

                # Process events in chronological order (reverse the list)
                for record_id, xml_str in reversed(events_to_process):
                    if not self.running:
                        break
                        
                    try:
                        event_dict = self._parse_xml(xml_str)
                        if event_dict:
                            await self.callback(event_dict)
                            
                            # Track highest processed ID
                            if record_id and record_id > self._highest_processed_id:
                                self._highest_processed_id = record_id
                                
                    except Exception as e:
                        logger.debug(f"Event parse error: {e}")

            except Exception as e:
                # Log error but continue trying - Sysmon might be unavailable temporarily
                logger.warning(f"Sysmon polling error (will retry): {e}")
                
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

    def _parse_xml(self, xml: str) -> Optional[dict]:
        """Parse Sysmon XML safely."""
        try:
            root = ET.fromstring(xml)

            # Strip namespaces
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

            eventdata = root.find("EventData")
            if eventdata is None:
                return None

            raw_data: Dict[str, Any] = {}
            for data in eventdata.findall("Data"):
                name = data.attrib.get("Name")
                if name:
                    raw_data[name] = data.text or ""

            if not raw_data:
                return None

            event_dict = {
                "event_id": event_id,
                "event_type": self._map_event_type(event_id),
                "timestamp": timestamp,
                "computer": computer,
                "raw_data": raw_data,
            }

            # Image
            image = raw_data.get("Image")
            if image:
                event_dict["process_name"] = image.split("\\")[-1].lower()
                event_dict["image_path"] = image.lower()

            # ParentImage
            if "ParentImage" in raw_data:
                parent_image = raw_data["ParentImage"]
                event_dict["parent_process_name"] = parent_image.split("\\")[-1].lower()
                event_dict["parent_image_path"] = parent_image.lower()

            # SourceImage
            if "SourceImage" in raw_data:
                source_image = raw_data["SourceImage"]
                event_dict["source_process_name"] = source_image.split("\\")[-1].lower()
                event_dict["source_image_path"] = source_image.lower()
                if "Image" not in raw_data:
                    event_dict["process_name"] = source_image.split("\\")[-1].lower()
                    event_dict["image_path"] = source_image.lower()

            if "CommandLine" in raw_data:
                event_dict["command_line"] = raw_data["CommandLine"]

            if "User" in raw_data:
                user = raw_data["User"]
                if "\\" in user:
                    user = user.split("\\")[-1]
                elif "@" in user:
                    user = user.split("@")[0]
                event_dict["user"] = user
                event_dict["full_user"] = raw_data["User"]

            if "TargetImage" in raw_data:
                event_dict["target_image"] = raw_data["TargetImage"]

            if "GrantedAccess" in raw_data:
                event_dict["granted_access"] = raw_data["GrantedAccess"]

            if "TargetObject" in raw_data:
                event_dict["target_object"] = raw_data["TargetObject"]

            # Network fields
            if "DestinationIp" in raw_data:
                event_dict["destination_ip"] = raw_data["DestinationIp"]
            if "DestinationPort" in raw_data:
                event_dict["destination_port"] = raw_data["DestinationPort"]
            if "DestinationHostname" in raw_data:
                event_dict["destination_hostname"] = raw_data["DestinationHostname"]
            if "SourceIp" in raw_data:
                event_dict["source_ip"] = raw_data["SourceIp"]
            if "SourcePort" in raw_data:
                event_dict["source_port"] = raw_data["SourcePort"]
            if "Protocol" in raw_data:
                event_dict["protocol"] = raw_data["Protocol"]

            if "TargetFilename" in raw_data:
                event_dict["target_filename"] = raw_data["TargetFilename"]

            if "Hashes" in raw_data:
                event_dict["hashes"] = raw_data["Hashes"]

            if "IntegrityLevel" in raw_data:
                event_dict["integrity_level"] = raw_data["IntegrityLevel"]

            return event_dict

        except Exception as e:
            logger.error(f"XML parse failed: {e}", exc_info=True)
            return None

    @staticmethod
    def _map_event_type(event_id: int) -> str:
        return {
            1: "ProcessCreate",
            3: "NetworkConnect",
            5: "ProcessTerminate",
            7: "ImageLoad",
            8: "CreateRemoteThread",
            10: "ProcessAccess",
            11: "FileCreate",
            12: "RegistryEvent",
            13: "RegistrySetValue",
            22: "DNSQuery",
            23: "FileDelete",
        }.get(event_id, "Unknown")

    def stop(self):
        logger.info("Stopping Sysmon collector")
        self.running = False

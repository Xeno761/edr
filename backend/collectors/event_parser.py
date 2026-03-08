"""
APEX-EDR Sysmon Event Parser
"""

import xml.etree.ElementTree as ET
from typing import Dict, Any, Optional
from datetime import datetime
from utils.helpers import normalize_timestamp, extract_process_name, sanitize_command_line
from utils.logger import setup_logger

logger = setup_logger(__name__)

class EventParser:
    """Parse Sysmon XML events into structured format"""
    
    @staticmethod
    def parse_event(xml_string: str) -> Optional[Dict[str, Any]]:
        """Parse Sysmon XML event"""
        try:
            root = ET.fromstring(xml_string)
            
            # Extract System section
            system = root.find('.//{http://schemas.microsoft.com/win/2004/08/events/event}System')
            if system is None:
                return None
            
            event_id_elem = system.find('.//{http://schemas.microsoft.com/win/2004/08/events/event}EventID')
            time_created = system.find('.//{http://schemas.microsoft.com/win/2004/08/events/event}TimeCreated')
            computer = system.find('.//{http://schemas.microsoft.com/win/2004/08/events/event}Computer')
            
            if event_id_elem is None:
                return None
            
            event_id = int(event_id_elem.text)
            timestamp = time_created.get('SystemTime') if time_created is not None else datetime.utcnow().isoformat()
            
            # Extract EventData
            event_data = root.find('.//{http://schemas.microsoft.com/win/2004/08/events/event}EventData')
            data_dict = {}
            
            if event_data is not None:
                for data in event_data.findall('.//{http://schemas.microsoft.com/win/2004/08/events/event}Data'):
                    name = data.get('Name')
                    value = data.text or ""
                    if name:
                        data_dict[name] = value
            
            # Build normalized event
            normalized_event = {
                "event_id": event_id,
                "timestamp": normalize_timestamp(timestamp),
                "computer": computer.text if computer is not None else "Unknown",
                "event_type": EventParser._get_event_type(event_id),
                "raw_data": data_dict
            }
            
            # Add event-specific fields
            if event_id == 1:  # Process Creation
                normalized_event.update(EventParser._parse_process_create(data_dict))
            elif event_id == 3:  # Network Connection
                normalized_event.update(EventParser._parse_network_connect(data_dict))
            elif event_id == 8:  # CreateRemoteThread
                normalized_event.update(EventParser._parse_create_remote_thread(data_dict))
            elif event_id == 10:  # ProcessAccess
                normalized_event.update(EventParser._parse_process_access(data_dict))
            elif event_id == 11:  # FileCreate
                normalized_event.update(EventParser._parse_file_create(data_dict))
            elif event_id == 13:  # RegistrySetValue
                normalized_event.update(EventParser._parse_registry_set(data_dict))
            elif event_id == 22:  # DNSQuery
                normalized_event.update(EventParser._parse_dns_query(data_dict))
            
            return normalized_event
            
        except Exception as e:
            logger.error(f"Error parsing event: {e}")
            return None
    
    @staticmethod
    def _get_event_type(event_id: int) -> str:
        """Map event ID to human-readable type"""
        types = {
            1: "ProcessCreate",
            3: "NetworkConnect",
            7: "ImageLoad",
            8: "CreateRemoteThread",
            10: "ProcessAccess",
            11: "FileCreate",
            13: "RegistrySetValue",
            22: "DNSQuery"
        }
        return types.get(event_id, f"EventID_{event_id}")
    
    @staticmethod
    def _parse_process_create(data: Dict[str, str]) -> Dict[str, Any]:
        """Parse Process Creation event"""
        return {
            "process_guid": data.get("ProcessGuid", ""),
            "process_id": data.get("ProcessId", ""),
            "image": data.get("Image", ""),
            "process_name": extract_process_name(data.get("Image", "")),
            "command_line": sanitize_command_line(data.get("CommandLine", "")),
            "parent_process_guid": data.get("ParentProcessGuid", ""),
            "parent_process_id": data.get("ParentProcessId", ""),
            "parent_image": data.get("ParentImage", ""),
            "parent_process_name": extract_process_name(data.get("ParentImage", "")),
            "parent_command_line": sanitize_command_line(data.get("ParentCommandLine", "")),
            "user": data.get("User", ""),
            "integrity_level": data.get("IntegrityLevel", ""),
            "hashes": data.get("Hashes", "")
        }
    
    @staticmethod
    def _parse_network_connect(data: Dict[str, str]) -> Dict[str, Any]:
        """Parse Network Connection event"""
        return {
            "process_guid": data.get("ProcessGuid", ""),
            "process_id": data.get("ProcessId", ""),
            "image": data.get("Image", ""),
            "process_name": extract_process_name(data.get("Image", "")),
            "user": data.get("User", ""),
            "protocol": data.get("Protocol", ""),
            "source_ip": data.get("SourceIp", ""),
            "source_port": data.get("SourcePort", ""),
            "destination_ip": data.get("DestinationIp", ""),
            "destination_port": data.get("DestinationPort", ""),
            "destination_hostname": data.get("DestinationHostname", "")
        }
    
    @staticmethod
    def _parse_create_remote_thread(data: Dict[str, str]) -> Dict[str, Any]:
        """Parse CreateRemoteThread event"""
        return {
            "source_process_guid": data.get("SourceProcessGuid", ""),
            "source_process_id": data.get("SourceProcessId", ""),
            "source_image": data.get("SourceImage", ""),
            "source_process_name": extract_process_name(data.get("SourceImage", "")),
            "target_process_guid": data.get("TargetProcessGuid", ""),
            "target_process_id": data.get("TargetProcessId", ""),
            "target_image": data.get("TargetImage", ""),
            "target_process_name": extract_process_name(data.get("TargetImage", "")),
            "user": data.get("User", "")
        }
    
    @staticmethod
    def _parse_process_access(data: Dict[str, str]) -> Dict[str, Any]:
        """Parse ProcessAccess event"""
        return {
            "source_process_guid": data.get("SourceProcessGuid", ""),
            "source_process_id": data.get("SourceProcessId", ""),
            "source_image": data.get("SourceImage", ""),
            "source_process_name": extract_process_name(data.get("SourceImage", "")),
            "target_process_guid": data.get("TargetProcessGuid", ""),
            "target_process_id": data.get("TargetProcessId", ""),
            "target_image": data.get("TargetImage", ""),
            "target_process_name": extract_process_name(data.get("TargetImage", "")),
            "granted_access": data.get("GrantedAccess", ""),
            "call_trace": data.get("CallTrace", ""),
            "user": data.get("User", "")
        }
    
    @staticmethod
    def _parse_file_create(data: Dict[str, str]) -> Dict[str, Any]:
        """Parse FileCreate event"""
        return {
            "process_guid": data.get("ProcessGuid", ""),
            "process_id": data.get("ProcessId", ""),
            "image": data.get("Image", ""),
            "process_name": extract_process_name(data.get("Image", "")),
            "target_filename": data.get("TargetFilename", ""),
            "user": data.get("User", "")
        }
    
    @staticmethod
    def _parse_registry_set(data: Dict[str, str]) -> Dict[str, Any]:
        """Parse Registry SetValue event"""
        return {
            "process_guid": data.get("ProcessGuid", ""),
            "process_id": data.get("ProcessId", ""),
            "image": data.get("Image", ""),
            "process_name": extract_process_name(data.get("Image", "")),
            "target_object": data.get("TargetObject", ""),
            "details": data.get("Details", ""),
            "user": data.get("User", "")
        }
    
    @staticmethod
    def _parse_dns_query(data: Dict[str, str]) -> Dict[str, Any]:
        """Parse DNS Query event"""
        return {
            "process_guid": data.get("ProcessGuid", ""),
            "process_id": data.get("ProcessId", ""),
            "image": data.get("Image", ""),
            "process_name": extract_process_name(data.get("Image", "")),
            "query_name": data.get("QueryName", ""),
            "query_results": data.get("QueryResults", ""),
            "user": data.get("User", "")
        }
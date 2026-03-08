"""
APEX-EDR Configuration Management
"""

import yaml
from pathlib import Path
from typing import Dict, Any

class Config:
    """Application configuration"""
    
    def __init__(self, config_path: str = "../config/apex_config.yaml"):
        self.config_path = Path(config_path)
        self.config = self._load_config()
    
    def _load_config(self) -> Dict[str, Any]:
        """Load configuration from YAML file"""
        if self.config_path.exists():
            with open(self.config_path, 'r') as f:
                return yaml.safe_load(f)
        
        # Default configuration
        return {
            "sysmon": {
                "log_path": "Microsoft-Windows-Sysmon/Operational",
                "polling_interval": 1
            },
            "detection": {
                "correlation_window": 300,
                "rules_directory": "./rules"
            },
            "storage": {
                "database_path": "./data/apex.db",
                "retention_days": 30
            },
            "api": {
                "host": "0.0.0.0",
                "port": 8000,
                "cors_origins": ["http://localhost:3000"]
            },
            "logging": {
                "level": "INFO",
                "file": "./logs/apex.log"
            }
        }
    
    def get(self, key: str, default: Any = None) -> Any:
        """Get configuration value by key (supports dot notation)"""
        keys = key.split('.')
        value = self.config
        
        for k in keys:
            if isinstance(value, dict):
                value = value.get(k, default)
            else:
                return default
        
        return value

# Global config instance
config = Config()
from pydantic import BaseModel
from typing import Optional, Dict, List
from datetime import datetime

# Risk Models
class RiskScoreResponse(BaseModel):
    zone_id: str
    classification: str
    risk_score: float
    confidence: float
    trend: Optional[str] = None
    factors: Optional[Dict[str, float]] = None

class ZoneResponse(BaseModel):
    zone_id: str
    zone_name: str
    center_lat: float
    center_lon: float
    risk_score: float
    classification: str
    last_updated: datetime

class MapResponse(BaseModel):
    zones: List[ZoneResponse]
    total_zones: int
    generated_at: datetime

class HeatmapPoint(BaseModel):
    lat: float
    lon: float
    intensity: float

class HeatmapResponse(BaseModel):
    points: List[HeatmapPoint]

# Incident Report Models
class IncidentReportCreate(BaseModel):
    incident_type: str
    latitude: float
    longitude: float
    description: Optional[str] = None
    severity: str
    photo_url: Optional[str] = None

class IncidentReportResponse(BaseModel):
    report_id: str
    status: str
    trust_score: float
    zone_id: Optional[str] = None
    message: str
    created_at: datetime

from fastapi import APIRouter, HTTPException
from models.schemas import IncidentReportCreate, IncidentReportResponse
from services.trust_scorer import compute_trust_score
from utils.supabase import supabase_client
from utils.geo import find_zone_for_coords
from datetime import datetime, timezone

router = APIRouter(prefix="/reports", tags=["reports"])


@router.post("/", status_code=201)
async def submit_report(report: IncidentReportCreate):
    """Submit a new incident report with auto zone assignment and trust scoring."""
    try:
        # Auto-assign zone based on coordinates
        zones_resp = supabase_client.table("zones").select("id, center_lat, center_lon").eq("is_active", True).execute()
        zones = zones_resp.data or []
        matched_zone = find_zone_for_coords(report.latitude, report.longitude, zones)
        zone_id = matched_zone["id"] if matched_zone else None

        # Compute trust score
        trust = compute_trust_score(
            is_anonymous=True,  # Default anonymous for now
            user_trust_level=1.0,
            zone_id=zone_id,
            severity=report.severity,
        )

        record = {
            "incident_type": report.incident_type,
            "latitude": report.latitude,
            "longitude": report.longitude,
            "description": report.description,
            "severity": report.severity,
            "photo_url": report.photo_url,
            "trust_score": trust,
            "status": "active",
            "zone_id": zone_id,
            "is_anonymous": True,
        }

        response = supabase_client.table("reports").insert(record).execute()
        data = response.data
        if not data:
            raise Exception("Failed to insert report into database.")

        new_report = data[0]
        return IncidentReportResponse(
            report_id=new_report["id"],
            status=new_report["status"],
            trust_score=new_report["trust_score"],
            zone_id=new_report.get("zone_id"),
            message="Report received. We'll alert authorities if risk is confirmed.",
            created_at=datetime.fromisoformat(new_report["created_at"]) if new_report.get("created_at") else datetime.now(timezone.utc)
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/")
async def get_reports(zone_id: str = None, status: str = "active", limit: int = 20, offset: int = 0):
    """Fetch paginated reports."""
    try:
        query = supabase_client.table("reports") \
            .select("*") \
            .order("created_at", desc=True) \
            .range(offset, offset + limit - 1)

        if zone_id:
            query = query.eq("zone_id", zone_id)
        if status:
            query = query.eq("status", status)

        response = query.execute()
        return {"total": len(response.data or []), "reports": response.data or []}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.patch("/{report_id}/flag")
async def flag_report(report_id: str, flag_reason: str = "", admin_note: str = ""):
    """Admin: flag or reject a report."""
    try:
        resp = supabase_client.table("reports") \
            .update({
                "status": "flagged",
                "flag_reason": flag_reason or admin_note,
                "trust_score": 0.1,
            }) \
            .eq("id", report_id) \
            .execute()

        if not resp.data:
            raise HTTPException(status_code=404, detail="Report not found")

        return {
            "report_id": report_id,
            "status": "flagged",
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

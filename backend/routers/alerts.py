from fastapi import APIRouter, HTTPException
from utils.supabase import supabase_client
from datetime import datetime, timezone

router = APIRouter(prefix="/alerts", tags=["alerts"])


@router.get("/")
async def get_alerts(zone_id: str = None, status: str = None, limit: int = 50):
    """Fetch alerts, optionally filtered by zone_id and status."""
    try:
        query = supabase_client.table("alerts").select("*").order("triggered_at", desc=True).limit(limit)
        if zone_id:
            query = query.eq("zone_id", zone_id)
        if status:
            query = query.eq("delivery_status", status)
        resp = query.execute()
        return {"alerts": resp.data or []}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/manual", status_code=201)
async def manual_alert(zone_id: str, alert_type: str = "WARNING", custom_message: str = ""):
    """Admin: manually trigger an alert for a zone."""
    try:
        # Fetch opted-in users in the zone
        users_resp = supabase_client.table("users") \
            .select("id", count="exact") \
            .eq("zone_id", zone_id) \
            .eq("alert_opt_in", True) \
            .execute()
        recipient_count = users_resp.count or 0

        record = {
            "zone_id": zone_id,
            "triggered_by": "admin",
            "alert_type": alert_type,
            "message": custom_message or f"Manual {alert_type} alert for this zone.",
            "channels": ["whatsapp", "email"],
            "recipients_count": recipient_count,
            "delivery_status": "queued",
        }
        resp = supabase_client.table("alerts").insert(record).execute()
        new_alert = resp.data[0] if resp.data else {}

        return {
            "alert_id": new_alert.get("id"),
            "status": "queued",
            "estimated_recipients": recipient_count,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

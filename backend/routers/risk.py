from fastapi import APIRouter, HTTPException
from models.schemas import RiskScoreResponse, MapResponse, ZoneResponse, HeatmapResponse, HeatmapPoint
from services.risk_engine import calculate_zone_risk, recalculate_all_zones
from utils.supabase import supabase_client
from utils.geo import haversine
from datetime import datetime, timezone

router = APIRouter(prefix="/risk", tags=["risk"])


@router.get("/zone/{zone_id}")
async def get_zone_risk(zone_id: str):
    """Get current risk data for a specific zone."""
    try:
        # Fetch latest risk score
        resp = supabase_client.table("risk_scores") \
            .select("*") \
            .eq("zone_id", zone_id) \
            .order("computed_at", desc=True) \
            .limit(1) \
            .execute()

        data = resp.data
        if not data:
            raise HTTPException(status_code=404, detail="Risk score not found for zone")

        s = data[0]

        # Fetch zone info
        zone_resp = supabase_client.table("zones").select("name").eq("id", zone_id).limit(1).execute()
        zone_name = zone_resp.data[0]["name"] if zone_resp.data else "Unknown Zone"

        # Fetch nearest shelter
        nearest_shelter = None
        try:
            zone_data = supabase_client.table("zones").select("center_lat, center_lon").eq("id", zone_id).limit(1).execute()
            if zone_data.data:
                z = zone_data.data[0]
                res_resp = supabase_client.table("resources").select("*").eq("type", "shelter").eq("is_operational", True).execute()
                shelters = res_resp.data or []
                if shelters:
                    for sh in shelters:
                        sh["_dist"] = haversine(z["center_lat"], z["center_lon"], sh["latitude"], sh["longitude"])
                    shelters.sort(key=lambda x: x["_dist"])
                    best = shelters[0]
                    nearest_shelter = {
                        "name": best["name"],
                        "address": best["address"],
                        "distance_km": round(best["_dist"], 1),
                        "lat": best["latitude"],
                        "lon": best["longitude"],
                    }
        except Exception:
            pass

        return {
            "zone_id": zone_id,
            "zone_name": zone_name,
            "risk_score": s.get("score", 0),
            "classification": s.get("classification", "SAFE"),
            "confidence": s.get("confidence", 0),
            "trend": s.get("trend", "stable"),
            "factors": {
                "fire_proximity": s.get("factor_fire", 0),
                "aqi": s.get("factor_aqi", 0),
                "active_reports": s.get("factor_reports", 0),
                "weather": s.get("factor_weather", 0),
            },
            "forecast_6h": s.get("forecast_6h"),
            "last_updated": s.get("computed_at"),
            "recommended_action": s.get("recommended_action", "NO_ACTION_REQUIRED") if "recommended_action" in s else "NO_ACTION_REQUIRED",
            "nearest_shelter": nearest_shelter,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/map")
async def get_risk_map():
    """Get all zones with current risk scores for map rendering."""
    try:
        zones_resp = supabase_client.table("zones").select("*").eq("is_active", True).execute()
        zones_data = zones_resp.data or []

        zones_res = []
        for z in zones_data:
            # Fetch latest score for this zone
            score_resp = supabase_client.table("risk_scores") \
                .select("score, classification, computed_at") \
                .eq("zone_id", z["id"]) \
                .order("computed_at", desc=True) \
                .limit(1) \
                .execute()

            score_data = score_resp.data[0] if score_resp.data else {}
            zones_res.append({
                "zone_id": z["id"],
                "zone_name": z["name"],
                "center_lat": z["center_lat"],
                "center_lon": z["center_lon"],
                "polygon": z.get("polygon"),
                "risk_score": score_data.get("score", 0),
                "classification": score_data.get("classification", "SAFE"),
                "factor_aqi": score_data.get("factor_aqi", 0),
                "last_updated": score_data.get("computed_at", datetime.now(timezone.utc).isoformat()),
            })

        return {
            "zones": zones_res,
            "total_zones": len(zones_res),
            "generated_at": datetime.now(timezone.utc).isoformat(),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/heatmap")
async def get_risk_heatmap():
    """Return fire hotspot points for heatmap visualization."""
    try:
        from datetime import timedelta
        cutoff = (datetime.now(timezone.utc) - timedelta(hours=24)).isoformat()
        resp = supabase_client.table("satellite_data") \
            .select("fire_latitude, fire_longitude, frp") \
            .gte("fetched_at", cutoff) \
            .execute()

        points = []
        for row in (resp.data or []):
            frp = row.get("frp") or 0
            points.append({
                "lat": row["fire_latitude"],
                "lon": row["fire_longitude"],
                "intensity": min(frp / 100.0, 1.0),
            })

        return {"points": points}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/trigger-recalculation")
async def trigger_recalculation(zone_id: str = None):
    """Trigger risk recalculation for one zone or all zones."""
    if zone_id:
        zone_resp = supabase_client.table("zones").select("id, center_lat, center_lon").eq("id", zone_id).limit(1).execute()
        if not zone_resp.data:
            raise HTTPException(status_code=404, detail="Zone not found")
        z = zone_resp.data[0]
        result = calculate_zone_risk(z["id"], z["center_lat"], z["center_lon"])

        record = {
            "zone_id": result["zone_id"],
            "score": result["score"],
            "classification": result["classification"],
            "confidence": result["confidence"],
            "trend": result["trend"],
            "forecast_6h": result["forecast_6h"],
            "factor_fire": result["factor_fire"],
            "factor_aqi": result["factor_aqi"],
            "factor_reports": result["factor_reports"],
            "factor_weather": result["factor_weather"],
        }
        supabase_client.table("risk_scores").insert(record).execute()
        return {"status": "success", "result": result}
    else:
        await recalculate_all_zones()
        return {"status": "success", "message": "All zones recalculated"}

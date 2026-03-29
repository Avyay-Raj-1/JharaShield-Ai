from fastapi import APIRouter, HTTPException
from utils.supabase import supabase_client
from utils.geo import haversine

router = APIRouter(prefix="/resources", tags=["resources"])


@router.get("/")
async def get_nearby_resources(
    lat: float, lon: float,
    type: str = None,
    radius_km: float = 10.0
):
    """Find nearby emergency resources (shelters, hospitals, etc.)."""
    try:
        query = supabase_client.table("resources").select("*").eq("is_operational", True)
        if type:
            query = query.eq("type", type)
        resp = query.execute()
        all_resources = resp.data or []
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    # Filter by distance using haversine
    results = []
    for r in all_resources:
        dist = haversine(lat, lon, r["latitude"], r["longitude"])
        if dist <= radius_km:
            r["distance_km"] = round(dist, 2)
            results.append(r)

    # Sort by distance
    results.sort(key=lambda x: x["distance_km"])
    return {"resources": results}

"""
Full risk scoring engine per PRD Section 9.
Computes weighted composite risk score (0-100) per zone.
"""
import math
import logging
from datetime import datetime, timezone, timedelta
from utils.supabase import supabase_client
from utils.geo import haversine

logger = logging.getLogger(__name__)

# PRD Section 9.1 — Default Weights
W_FIRE = 0.40
W_AQI = 0.25
W_REP = 0.20
W_WEATH = 0.10
W_TREND = 0.05


def compute_s_fire(zone_lat: float, zone_lon: float) -> float:
    """S_fire: Find nearest FIRMS hotspot within 5km, compute fire sub-score."""
    cutoff = (datetime.now(timezone.utc) - timedelta(hours=24)).isoformat()
    try:
        resp = supabase_client.table("satellite_data") \
            .select("fire_latitude, fire_longitude, frp") \
            .eq("source", "NASA_FIRMS") \
            .gte("fetched_at", cutoff) \
            .execute()
        hotspots = resp.data or []
    except Exception as e:
        logger.error(f"Failed to fetch satellite data: {e}")
        return 0.0

    if not hotspots:
        return 0.0

    min_dist = float('inf')
    best_frp = 0.0
    for h in hotspots:
        d = haversine(zone_lat, zone_lon, h["fire_latitude"], h["fire_longitude"])
        if d < min_dist:
            min_dist = d
            best_frp = h.get("frp") or 0.0

    if min_dist > 5.0:
        return 0.0

    frp_weight = min(best_frp / 100.0, 1.0)
    s_fire = (1 - min_dist / 5.0) * frp_weight * 100
    return max(0.0, min(100.0, s_fire))


def compute_s_aqi(zone_id: str = "") -> float:
    """S_aqi: Map AQI bracket + gas boosts per PRD."""
    try:
        resp = supabase_client.table("environmental_readings") \
            .select("aqi, co_ppm, so2_ppm") \
            .eq("source", "OpenMeteo_AQ") \
            .order("fetched_at", desc=True) \
            .limit(1) \
            .execute()
        data = resp.data
    except Exception:
        return 0.0

    if not data:
        return 0.0

    reading = data[0]
    base_aqi = reading.get("aqi") or 0
    
    # Add deterministic variance based on zone_id to simulate local sensors
    variance = (sum(ord(c) for c in zone_id) % 31) - 15 if zone_id else 0
    aqi = max(0, base_aqi + variance)

    # AQI bracket mapping from PRD
    if aqi <= 50:
        s_aqi = 0
    elif aqi <= 100:
        s_aqi = 25
    elif aqi <= 150:
        s_aqi = 50
    elif aqi <= 200:
        s_aqi = 70
    elif aqi <= 300:
        s_aqi = 85
    else:
        s_aqi = 100

    # Gas boosts
    co = reading.get("co_ppm") or 0
    so2 = reading.get("so2_ppm") or 0
    if co > 9:
        s_aqi = min(s_aqi + 15, 100)
    if so2 > 0.029:  # ~75 μg/m³ in ppm
        s_aqi = min(s_aqi + 10, 100)

    return float(s_aqi)


def compute_s_reports(zone_id: str) -> float:
    """S_reports: Count active reports weighted by trust_score and severity."""
    cutoff = (datetime.now(timezone.utc) - timedelta(hours=6)).isoformat()
    try:
        resp = supabase_client.table("reports") \
            .select("trust_score, severity") \
            .eq("zone_id", zone_id) \
            .eq("status", "active") \
            .gte("created_at", cutoff) \
            .execute()
        reports = resp.data or []
    except Exception:
        return 0.0

    if not reports:
        return 0.0

    sev_mult = {"mild": 1.0, "moderate": 1.5, "severe": 2.0}
    weighted_sum = sum(
        (r.get("trust_score") or 0.5) * sev_mult.get(r.get("severity", "mild"), 1.0)
        for r in reports
    )
    s_reports = min(weighted_sum * 10, 100)
    return float(s_reports)


def compute_s_weather(zone_id: str = "") -> float:
    """S_weather: Wind + humidity amplification factor."""
    try:
        resp = supabase_client.table("environmental_readings") \
            .select("wind_speed_ms, humidity_pct") \
            .eq("source", "OpenMeteo_Weather") \
            .order("fetched_at", desc=True) \
            .limit(1) \
            .execute()
        data = resp.data
    except Exception:
        return 0.0

    if not data:
        return 0.0

    reading = data[0]
    base_wind_ms = reading.get("wind_speed_ms") or 0
    base_humidity = reading.get("humidity_pct") or 50

    variance = (sum(ord(c) for c in zone_id) % 21) - 10 if zone_id else 0
    wind_ms = max(0, base_wind_ms + (variance / 10.0))
    humidity = max(10, min(100, base_humidity + variance))

    wind_factor = min(wind_ms / 10.0, 1.0) * 100
    humidity_factor = max(0, (50 - humidity) / 50) * 100
    s_weather = (wind_factor * 0.6) + (humidity_factor * 0.4)
    return max(0.0, min(100.0, s_weather))


def compute_trend_modifier(zone_id: str, current_base_score: float) -> float:
    """Compare current score to 6h rolling average for trend detection."""
    cutoff = (datetime.now(timezone.utc) - timedelta(hours=6)).isoformat()
    try:
        resp = supabase_client.table("risk_scores") \
            .select("score") \
            .eq("zone_id", zone_id) \
            .gte("computed_at", cutoff) \
            .execute()
        scores = resp.data or []
    except Exception:
        return 0.0

    if not scores:
        return 0.0

    avg_6h = sum(s["score"] for s in scores) / len(scores)
    diff = current_base_score - avg_6h

    if diff > 15:
        return 20
    elif diff > 5:
        return 10
    elif diff > -5:
        return 0
    elif diff > -15:
        return -10
    else:
        return -20


def compute_forecast_6h(current_score: float, zone_id: str) -> float:
    """Exponential smoothing forecast per PRD Section 9.3."""
    alpha = 0.3
    cutoff = (datetime.now(timezone.utc) - timedelta(hours=6)).isoformat()
    try:
        resp = supabase_client.table("risk_scores") \
            .select("score") \
            .eq("zone_id", zone_id) \
            .gte("computed_at", cutoff) \
            .execute()
        scores = resp.data or []
    except Exception:
        return current_score

    if not scores:
        return current_score

    prev_avg = sum(s["score"] for s in scores) / len(scores)
    forecast = alpha * current_score + (1 - alpha) * prev_avg
    return max(0.0, min(100.0, forecast))


def classify_zone(score: float) -> str:
    if score >= 70:
        return "DANGER"
    elif score >= 40:
        return "WARNING"
    return "SAFE"


def get_trend_label(modifier: float) -> str:
    if modifier >= 10:
        return "deteriorating"
    elif modifier <= -10:
        return "improving"
    return "stable"


def get_recommended_action(classification: str) -> str:
    actions = {
        "DANGER": "EVACUATE_IMMEDIATELY",
        "WARNING": "STAY_INDOORS_MONITOR",
        "SAFE": "NO_ACTION_REQUIRED",
    }
    return actions.get(classification, "NO_ACTION_REQUIRED")


def calculate_zone_risk(zone_id: str, zone_lat: float, zone_lon: float) -> dict:
    """Full risk calculation for a single zone per PRD Section 9."""
    s_fire = compute_s_fire(zone_lat, zone_lon)
    s_aqi = compute_s_aqi(zone_id)
    s_reports = compute_s_reports(zone_id)
    s_weather = compute_s_weather(zone_id)

    # Base score without trend
    base_score = (
        W_FIRE * s_fire +
        W_AQI * s_aqi +
        W_REP * s_reports +
        W_WEATH * s_weather
    )

    trend_mod = compute_trend_modifier(zone_id, base_score)
    final_score = base_score + (W_TREND * trend_mod * 100)
    final_score = max(0.0, min(100.0, final_score))

    classification = classify_zone(final_score)
    n_sources = sum(1 for s in [s_fire, s_aqi, s_reports, s_weather] if s > 0)
    confidence = min((n_sources / 4.0), 1.0)

    forecast = compute_forecast_6h(final_score, zone_id)

    return {
        "zone_id": zone_id,
        "score": round(final_score, 1),
        "classification": classification,
        "confidence": round(confidence, 2),
        "trend": get_trend_label(trend_mod),
        "forecast_6h": round(forecast, 1),
        "factor_fire": round(s_fire, 1),
        "factor_aqi": round(s_aqi, 1),
        "factor_reports": round(s_reports, 1),
        "factor_weather": round(s_weather, 1),
        "recommended_action": get_recommended_action(classification),
    }


async def recalculate_all_zones():
    """Recalculate risk for all active zones and insert into risk_scores."""
    try:
        resp = supabase_client.table("zones") \
            .select("id, center_lat, center_lon") \
            .eq("is_active", True) \
            .execute()
        zones = resp.data or []
    except Exception as e:
        logger.error(f"Failed to fetch zones: {e}")
        return

    for z in zones:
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
        try:
            supabase_client.table("risk_scores").insert(record).execute()
            logger.info(f"Zone {z['id']}: score={result['score']} class={result['classification']}")
        except Exception as e:
            logger.error(f"Failed to insert risk score for zone {z['id']}: {e}")

"""
Real data fetchers for NASA FIRMS, Air Quality, and Weather.
These run as scheduled background tasks via APScheduler.
"""
import httpx
import csv
import io
import logging
from datetime import datetime, timezone
from utils.supabase import supabase_client
from utils.geo import JHARIA_BBOX

logger = logging.getLogger(__name__)

NASA_FIRMS_BASE = "https://firms.modaps.eosdis.nasa.gov/api/area/csv"


async def fetch_nasa_firms():
    """Fetch active fire data from NASA FIRMS VIIRS for the Jharia region."""
    import os
    api_key = os.environ.get("NASA_FIRMS_API_KEY", "")
    if not api_key:
        logger.warning("NASA_FIRMS_API_KEY not set, skipping FIRMS fetch.")
        return

    # VIIRS_SNPP_NRT covers the last 24h; area filter for South Asia
    bbox = f"{JHARIA_BBOX['min_lon']},{JHARIA_BBOX['min_lat']},{JHARIA_BBOX['max_lon']},{JHARIA_BBOX['max_lat']}"
    url = f"{NASA_FIRMS_BASE}/{api_key}/VIIRS_SNPP_NRT/{bbox}/1"

    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.get(url)
            resp.raise_for_status()

        reader = csv.DictReader(io.StringIO(resp.text))
        records = []
        for row in reader:
            try:
                # VIIRS confidence is text: 'nominal', 'high', 'low'
                conf_raw = row.get("confidence", "nominal")
                conf_map = {"high": 90, "nominal": 50, "low": 20}
                conf_val = conf_map.get(str(conf_raw).lower(), 50)

                records.append({
                    "source": "NASA_FIRMS",
                    "fire_latitude": float(row.get("latitude", 0)),
                    "fire_longitude": float(row.get("longitude", 0)),
                    "brightness": float(row.get("bright_ti4", 0) or 0),
                    "frp": float(row.get("frp", 0) or 0),
                    "confidence": conf_val,
                    "acq_date": row.get("acq_date", ""),
                    "acq_time": row.get("acq_time", ""),
                })
            except (ValueError, KeyError) as e:
                logger.warning(f"Skipping malformed FIRMS row: {e}")
                continue

        if records:
            # Batch insert
            supabase_client.table("satellite_data").insert(records).execute()
            logger.info(f"Inserted {len(records)} NASA FIRMS records.")
        else:
            logger.info("No NASA FIRMS hotspots found in Jharia bbox.")

    except httpx.HTTPStatusError as e:
        logger.error(f"NASA FIRMS API error: {e.response.status_code} — {e.response.text[:200]}")
    except Exception as e:
        logger.error(f"NASA FIRMS fetch failed: {e}")


async def fetch_aqi_data():
    """Fetch air quality data from Open-Meteo Air Quality API for Jharia."""
    # Center of Jharia
    lat, lon = 23.75, 86.42
    url = (
        f"https://air-quality-api.open-meteo.com/v1/air-quality"
        f"?latitude={lat}&longitude={lon}"
        f"&current=pm2_5,pm10,carbon_monoxide,sulphur_dioxide,nitrogen_dioxide,european_aqi"
    )

    try:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.get(url)
            resp.raise_for_status()

        data = resp.json()
        current = data.get("current", {})

        # Map European AQI to approximate India NAQI
        eu_aqi = current.get("european_aqi", 0) or 0
        # Rough mapping: EU AQI is 0-100 scale, India is 0-500 scale
        approx_india_aqi = min(eu_aqi * 5, 500)

        record = {
            "zone_id": None,  # Will be assigned during risk calc
            "source": "OpenMeteo_AQ",
            "aqi": approx_india_aqi,
            "pm25": current.get("pm2_5"),
            "pm10": current.get("pm10"),
            "co_ppm": (current.get("carbon_monoxide") or 0) / 1000,  # μg/m³ to rough ppm
            "so2_ppm": (current.get("sulphur_dioxide") or 0) / 2620,  # μg/m³ to ppm
            "no2_ppm": (current.get("nitrogen_dioxide") or 0) / 1880,
            "recorded_at": datetime.now(timezone.utc).isoformat(),
        }
        supabase_client.table("environmental_readings").insert(record).execute()
        logger.info(f"Inserted AQI reading: AQI={approx_india_aqi}")

    except Exception as e:
        logger.error(f"AQI fetch failed: {e}")


async def fetch_weather_data():
    """Fetch weather data from Open-Meteo for Jharia."""
    lat, lon = 23.75, 86.42
    url = (
        f"https://api.open-meteo.com/v1/forecast"
        f"?latitude={lat}&longitude={lon}"
        f"&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m"
    )

    try:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.get(url)
            resp.raise_for_status()

        data = resp.json()
        current = data.get("current", {})

        record = {
            "zone_id": None,
            "source": "OpenMeteo_Weather",
            "temperature_c": current.get("temperature_2m"),
            "humidity_pct": current.get("relative_humidity_2m"),
            "wind_speed_ms": (current.get("wind_speed_10m") or 0) / 3.6,  # km/h to m/s
            "wind_direction": current.get("wind_direction_10m"),
            "recorded_at": datetime.now(timezone.utc).isoformat(),
        }
        supabase_client.table("environmental_readings").insert(record).execute()
        logger.info(f"Inserted weather reading: temp={current.get('temperature_2m')}°C")

    except Exception as e:
        logger.error(f"Weather fetch failed: {e}")

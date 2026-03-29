import logging
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from services.data_fetcher import fetch_nasa_firms, fetch_aqi_data, fetch_weather_data
from services.risk_engine import recalculate_all_zones
from utils.supabase import supabase_client
from datetime import datetime, timezone, timedelta

logger = logging.getLogger(__name__)

scheduler = AsyncIOScheduler()


async def cleanup_old_data():
    """Mark reports older than 6h as 'historical'."""
    cutoff = (datetime.now(timezone.utc) - timedelta(hours=6)).isoformat()
    try:
        supabase_client.table("reports") \
            .update({"status": "historical"}) \
            .eq("status", "active") \
            .lt("created_at", cutoff) \
            .execute()
        logger.info("Old reports marked as historical.")
    except Exception as e:
        logger.error(f"Cleanup failed: {e}")


def start_scheduler():
    scheduler.add_job(fetch_nasa_firms, 'interval', minutes=60, id='fetch_firms')
    scheduler.add_job(fetch_aqi_data, 'interval', minutes=30, id='fetch_aqi')
    scheduler.add_job(fetch_weather_data, 'interval', minutes=60, id='fetch_weather')
    scheduler.add_job(recalculate_all_zones, 'interval', minutes=15, id='recalc_risk')
    scheduler.add_job(cleanup_old_data, 'interval', hours=24, id='cleanup')

    scheduler.start()
    logger.info("APScheduler started with real data fetchers.")

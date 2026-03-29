import os
import sys
import time
import asyncio
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from ingest_api_data import ingest_and_recalculate
from escalate_dangers import escalate_dangers
from send_daily_reports import generate_and_send_summary

async def run_data_ingestion():
    try:
        await ingest_and_recalculate()
    except Exception as e:
        print(f"Data ingestion failed: {e}")

async def run_daily_summary():
    try:
        generate_and_send_summary()
    except Exception as e:
        print(f"Daily summary failed: {e}")

async def run_warning_escalation():
    try:
        escalate_dangers()
    except Exception as e:
        print(f"Warning escalation check failed: {e}")

async def main():
    scheduler = AsyncIOScheduler()
    
    # Workflow 4: Data Ingestion (every 30 mins)
    scheduler.add_job(
        run_data_ingestion, 
        trigger=CronTrigger(minute='*/30'),
        id="data_ingestion",
        name="Fetch AQI/FIRMS/Weather and Recalculate"
    )

    # Workflow 2: Daily Summary (every day at 07:00 IST)
    # Note: Depending on server timezone, this expects the cron to be in system local time.
    # To enforce IST, pass timezone='Asia/Kolkata' if pytz is available
    # For now, we'll schedule at 07:00 local
    try:
        import pytz
        tz = pytz.timezone("Asia/Kolkata")
    except ImportError:
        tz = None
        print("pytz not installed, running cron in system local time")
        
    scheduler.add_job(
        run_daily_summary, 
        trigger=CronTrigger(hour=7, minute=0, timezone=tz),
        id="daily_summary",
        name="Dispatch Daily Email Report"
    )

    # Workflow 5: Warning Escalation (every hour)
    scheduler.add_job(
        run_warning_escalation, 
        trigger=CronTrigger(minute=0), # runs on the hour
        id="warning_escalation",
        name="Escalate Lingering Dangers"
    )

    print("--- WAT Scheduler Started ---")
    scheduler.start()
    
    try:
        # Keep the main thread alive indefinitely to allow APScheduler to run async
        while True:
            await asyncio.sleep(60)
    except (KeyboardInterrupt, SystemExit):
        scheduler.shutdown()
        print("Shutting down WAT scheduler.")

if __name__ == "__main__":
    asyncio.run(main())

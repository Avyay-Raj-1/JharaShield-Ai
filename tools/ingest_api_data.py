import os
import sys
import asyncio

sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'backend'))
from services.data_fetcher import fetch_nasa_firms, fetch_aqi_data, fetch_weather_data
from services.risk_engine import recalculate_all_zones
from utils.supabase import supabase_client

async def ingest_and_recalculate():
    print("Starting Data Ingestion Cycle...")
    
    # 1. Fetch external sources concurrently
    try:
        await asyncio.gather(
            fetch_nasa_firms(),
            fetch_aqi_data(),
            fetch_weather_data(),
            return_exceptions=True
        )
        print("External API ingestion completed.")
    except Exception as e:
        print(f"Error during external fetch: {e}")
        # Could dispatch an admin email here as per the SOP

    # 2. Recalculate Risk Engine
    print("Triggering massive risk engine recalculation...")
    await recalculate_all_zones()

    # 3. Audit
    supabase_client.table("audit_logs").insert({
        "action": "AUTOMATED_DATA_INGESTION_COMPLETED",
        "details": "Fetched AQI, FIRMS, Weather and recalculated risks."
    }).execute()
    print("Cycle complete.")

if __name__ == "__main__":
    asyncio.run(ingest_and_recalculate())

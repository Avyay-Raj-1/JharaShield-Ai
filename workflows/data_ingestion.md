# Workflow: Sensor & Satellite Data Ingestion

**Objective:**
Every 30 minutes, orchestrate a parallelized fetch of OpenAQ, Open-Meteo, and NASA FIRMS satellite data. Transmute this data into the backend Supabase schema and broadly trigger a recalculation across all active zones.

**Trigger:**
- Fired by a scheduled cron job (running via `APScheduler` or equivalent) specifically at intervals of 30 minutes.

**Expected Inputs:**
- Environment configurations (e.g., API keys, geo-bounding boxes).

**Tool to Execute:**
- `tools/ingest_api_data.py` (which internally wraps `data_fetcher.py`).

**Execution Steps (via Tool):**
1. **Parallel Fetch Execution**: Initiate asynchronous GET operations against 3 external APIs: OpenAQ, Open-Meteo, NASA FIRMS. 
2. **Schema Translation**: Iterate JSON blocks to correctly construct matching dictionaries for the Supabase tables (`environmental_readings`, `satellite_data`).
3. **Database Upsert**: Batch insert into the specific environment readings and FIRMS coordinates.
4. **Trigger Risk Scoring Cycle**: Force execute `recalculate_all_zones()` logic for Jharia shielding matrix. 
5. **Admin Error Alerts**: If *any* external API call entirely fails, log the exception and automatically forward a warning email stating "Data Ingestion Pipeline Blocked" to the admin email.

**Error Handling:**
- Do not halt the entire batch if only one API (e.g. OpenAQ) is unreachable. Let the other services pass into Supabase seamlessly.

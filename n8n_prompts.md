# n8n AI Automation Prompts for JhariaShield AI

You have mentioned that you will build the n8n automations yourself using n8n AI. Paste the following prompts into the n8n AI node generator or chat to instantly build out the 5 required workflows defined in the PRD.

---

## Workflow 1: Danger Alert Dispatch
**Prompt for n8n AI:**
> Create a workflow triggered by a Supabase Webhook. This webhook will fire when a new row is inserted into the `risk_scores` table where `classification` equals 'DANGER'. First, query the Supabase `zones` table to fetch the zone details (name, population, center coordinates). Then, query the `alerts` table to check if an alert for this same `zone_id` was sent within the last 30 minutes to prevent deduplication; if yes, terminate the workflow here. Otherwise, query the Supabase `users` table to fetch all users in the affected zone who have `alert_opt_in` set to TRUE. Create an iterator/split-in-batches loop to process these users. For users with a phone number, use the HTTP request node to call the Twilio WhatsApp API (or CallMeBot) to send a DANGER alert message including the zone name, risk score, and recommended action. For users with an email, use the SMTP node (or Gmail node) to send an emergency email. Finally, insert a new row into the Supabase `alerts` table logging this dispatch, and insert a new row into the `audit_logs` table stating "DANGER alert dispatched for [zone_name]".

---

## Workflow 2: Daily Summary Report
**Prompt for n8n AI:**
> Create a workflow triggered by a Cron schedule that runs every day at 07:00 IST. First, connect to Supabase and aggregate yesterday's data from the `risk_scores` and `reports` tables, specifically finding zones that reached DANGER status, the total number of reports submitted, total alerts sent, and the average AQI per zone. Next, query the Supabase `users` table to fetch all users with the role 'admin'. Finally, use the SMTP (or Gmail) node to send a formatted daily summary email report to each of these admin users containing the aggregated metrics. After sending the emails, add a final step to insert an execution log into the Supabase `audit_logs` table.

---

## Workflow 3: New Report Cross-Check
**Prompt for n8n AI:**
> Create a workflow triggered by a Supabase Webhook when a new insert happens on the `reports` table. Extract the `zone_id` from the newly inserted report. Query the Supabase `reports` table to count all active reports for this specific `zone_id` submitted within the last 2 hours. Use an IF node to check if the report count is greater than or equal to 3 AND the sum of their `trust_score` is greater than 3.0. If this condition is met, use an HTTP Request node to make a POST call to `https://[your-fastapi-backend-url]/v1/risk/trigger-recalculation` passing the `zone_id`. In a parallel branch of the main workflow, find the reporter's email (if provided) and send them an email confirming the receipt of their report using SMTP. End the workflow by inserting an entry into the Supabase `audit_logs` table.

---

## Workflow 4: Sensor & Satellite Data Ingestion
**Prompt for n8n AI:**
> Create a workflow triggered by a Cron schedule running every 30 minutes. Use three parallel HTTP Request nodes: 
> 1. Call the OpenAQ API to fetch air quality data for the Jharia bounding box. 
> 2. Call the Open-Meteo API to fetch temperature, wind, and humidity.
> 3. Call the NASA FIRMS API to fetch satellite fire data for the last 6 hours.
> Once all data is fetched, use data transformation nodes to map the JSON responses to our database schema. Perform a batch insert of the parsed OpenAQ and Open-Meteo data into the Supabase `environmental_readings` table. Perform another batch insert of the NASA FIRMS data into the Supabase `satellite_data` table. Next, use an HTTP Request node to make a POST call to `https://[your-fastapi-backend-url]/v1/risk/recalculate-all` to trigger a risk scoring cycle. Finally, add an Error Trigger node so that if any of these API calls fail, an alert email is sent to the system admin via SMTP.

---

## Workflow 5: Warning Escalation
**Prompt for n8n AI:**
> Create a workflow triggered by a Cron schedule that runs every hour. Start by querying the Supabase `risk_scores` table to find any `zone_id` that has maintained a 'DANGER' classification for more than 2 hours continuously. For each of these zones, check the Supabase `alerts` table to verify if the last alert for this zone was sent more than 1 hour ago. Use an IF node to proceed only if both conditions are true. If true, use an HTTP Request node to trigger the Danger Alert Dispatch webhook (simulating a fresh Danger alert). Also, use a Supabase node to update the zone's status flags to indicate it needs manual admin review, and insert an entry into the `audit_logs` noting the warning escalation.

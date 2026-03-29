# Workflow: Danger Alert Dispatch

**Objective:**
When a risk score for any zone reaches the `DANGER` classification, immediately notify all opted-in users in that zone via SMS/WhatsApp and Email. 

**Trigger:**
- Fired by a `POST /webhooks/danger-alert` request from Supabase when a new `risk_scores` row is inserted with `classification = 'DANGER'`.

**Expected Inputs:**
- `zone_id` (UUID): The affected zone.
- `score` (float): The specific risk score.
- `confidence` (float): Engine confidence.

**Tool to Execute:**
- `tools/notify_danger.py`

**Execution Steps (via Tool):**
1. **Deduplication Check**: Query the `alerts` table. If an alert for this `zone_id` was sent in the last 30 minutes, abort execution (log "Skipping: Alert already sent recently").
2. **Fetch Zone Details**: Query the `zones` table for the zone's human-readable name.
3. **Fetch Opted-in Users**: Query the `users` table for this `zone_id` where `alert_opt_in = True`.
4. **Dispatch Whatsapp/SMS**: For each user with a populated phone number, call the Twilio API to send the emergency message.
5. **Dispatch Email**: For each user with an email, use the SMTP configuration to send a high-priority warning email.
6. **Log Event**: Insert a single record into the `alerts` table documenting the execution, recipient count, and timestamp.
7. **Log Audit**: Insert an entry into the `audit_logs` table.

**Error Handling:**
- If Twilio/SMTP fails for one user, catch the exception, log it, and continue to the next user. Do not fail the entire batch.
- If Supabase query fails, abort the tool and return HTTP 500 to the webhook caller.

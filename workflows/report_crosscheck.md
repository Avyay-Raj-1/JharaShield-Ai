# Workflow: New Report Cross-Check

**Objective:**
Rapidly validate incoming citizen incident reports and instigate an emergency automatic risk recalculation for the designated zone if community trust and quantity thresholds are met.

**Trigger:**
- Fired by a `POST /webhooks/new-report` request from Supabase following an insert on the `reports` table.

**Expected Inputs:**
- `report_id` (UUID): Specific inserted report.
- `reporter_id` (UUID): Associated user (could be anonymized).
- `zone_id` (UUID): Associated zone.

**Tool to Execute:**
- `tools/verify_reports.py`

**Execution Steps (via Tool):**
1. **Count Active Reports**: Execute a query to retrieve all active (non-resolved) reports matching the newly assigned `zone_id` within the last 2 hours.
2. **Threshold Verification**: Calculate total count and cumulative `trust_score`. If count >= 3 AND total trust score > 3.0, the threshold is considered met.
3. **Trigger Recalculation**: If met, internal dispatch a FastAPI-equivalent trigger (or internal module import) to strictly process `recalculate_zone_risk(zone_id)`.
4. **Email Confirmation**: If the user provided an email or is logged in contextually, dispatch an SMTP confirmation: "We've received your incident report and are assessing danger levels for your localized zone."
5. **Audit Trail**: Insert a log stating whether the report caused an emergency recalculation string or merely registered.

**Error Handling:**
- Failing to trigger recalculation is a critical error and should fire an immediate 500 equivalent. 

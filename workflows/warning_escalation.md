# Workflow: Warning Escalation

**Objective:**
Every 60 minutes, evaluate the state of danger across all Jharia zones. Escalate a redundant DANGER alert strictly to admin attention if the targeted zone has lingered unmitigated over a 2-hour window.

**Trigger:**
- Fired by a scheduled cron job (running via `APScheduler` or equivalent) specifically at intervals of 1 hour.

**Expected Inputs:**
- Backend configuration execution limits.

**Tool to Execute:**
- `tools/escalate_dangers.py`

**Execution Steps (via Tool):**
1. **Find Persistent Threat**: Scan the contiguous `risk_scores` output for any identical `zone_id` persisting as DANGER consecutively for >2 hours.
2. **Alert Gap Verification**: Ensure the exact target zone has NOT received an alert notification in the immediately preceding 1 hour. The condition validates to true ONLY IF both persistence and alert absence align.
3. **Escalate to System Webhook**: Generate an internal HTTP fetch sequence executing the `POST /webhooks/danger-alert` with an escalated `message_flag`.
4. **Mark Admin Review**: Update `zones` table or a specific flag pointing manually to admin review required for extended threat vectors.
5. **Trace Escalation**: Append the "Escalated prolonged DANGER for [zone]" marker straight into `audit_logs`.

**Error Handling:**
- Do not halt the check entirely if a single log inserts fails. Focus primarily on the DANGER ping payload processing successfully.

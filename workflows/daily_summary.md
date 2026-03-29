# Workflow: Daily Summary Report

**Objective:**
Every day at 07:00 IST, generate a comprehensive daily summary report for the preceding 24 hours. The report details the total incidents, average risk, and triggered alerts, and is dispatched exclusively to all users with `role = admin`.

**Trigger:**
- Fired by a scheduled cron job (running via `APScheduler` or equivalent) specifically at 07:00 IST.

**Expected Inputs:**
- Automatic time slice deduction (Now - 24h).

**Tool to Execute:**
- `tools/send_daily_reports.py`

**Execution Steps (via Tool):**
1. **Aggregate `risk_scores` Data**: Quantify the overall risk average and summarize zones that entered DANGER.
2. **Aggregate `reports` Data**: Total distinct incident reports made.
3. **Aggregate `alerts` Data**: Total mass alerts sent directly by the system over the last 24h.
4. **Fetch Admin Users**: Query the `users` table for emails where `role = admin`.
5. **Format HTML Email**: Render a professional, readable daily summary template encompassing the aggregated metrics.
6. **Dispatch Email via SMTP**: Iterate through admin emails and send the formulated template. 
7. **Execution Audit Log**: Register the completion into `audit_logs` (e.g. `action: "DAILY_REPORT_GENERATED"`).

**Error Handling:**
- Suppress minor failures (like one admin email bouncing) but loudly alert if the aggregation queries fail outright.

import os
import sys
import smtplib
from datetime import datetime, timezone, timedelta
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from dotenv import load_dotenv

sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'backend'))
from utils.supabase import supabase_client

load_dotenv(os.path.join(os.path.dirname(__file__), '..', '.env'))

SMTP_HOST = os.getenv("SMTP_HOST")
SMTP_PORT = int(os.getenv("SMTP_PORT", 587))
SMTP_USER = os.getenv("SMTP_USER")
SMTP_PASS = os.getenv("SMTP_PASS")
SMTP_FROM_EMAIL = os.getenv("SMTP_FROM_EMAIL")


def send_html_email(to_email, subject, body):
    if not SMTP_USER or not SMTP_PASS:
        print("SMTP missing for daily summary.")
        return False
    try:
        msg = MIMEMultipart()
        msg['From'] = SMTP_FROM_EMAIL
        msg['To'] = to_email
        msg['Subject'] = subject
        msg.attach(MIMEText(body, 'html'))
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as server:
            server.starttls()
            server.login(SMTP_USER, SMTP_PASS)
            server.send_message(msg)
        return True
    except Exception as e:
        print(f"Daily summary failed for {to_email}: {e}")
        return False


def generate_and_send_summary():
    print("Generating Daily Summary...")
    yesterday = (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()
    
    # Aggregate Danger Zones
    danger_resp = supabase_client.table("risk_scores") \
        .select("zone_id, classification") \
        .eq("classification", "DANGER") \
        .gte("computed_at", yesterday) \
        .execute()
    danger_zones_count = len(danger_resp.data) if danger_resp.data else 0

    # Aggregate Reports
    reports_resp = supabase_client.table("reports") \
        .select("id", count="exact") \
        .gte("created_at", yesterday) \
        .execute()
    total_reports = reports_resp.count or 0

    # Aggregate Alerts
    alerts_resp = supabase_client.table("alerts") \
        .select("id", count="exact") \
        .gte("triggered_at", yesterday) \
        .execute()
    total_alerts = alerts_resp.count or 0

    html_content = f"""
    <html>
        <body>
            <h2>JhariaShield AI - Daily System Summary</h2>
            <p>Here is your auto-generated daily report for the last 24 hours.</p>
            <ul>
                <li><strong>Instances of DANGER Zones:</strong> {danger_zones_count}</li>
                <li><strong>Citizen Reports Filed:</strong> {total_reports}</li>
                <li><strong>System Mass Alerts Sent:</strong> {total_alerts}</li>
            </ul>
            <p>Log in to your Admin Dashboard for full analysis.</p>
        </body>
    </html>
    """

    # Fetch Admins
    admins_resp = supabase_client.table("users").select("email").eq("role", "admin").execute()
    admins = admins_resp.data or []
    
    success_count = 0
    for admin in admins:
        if admin.get("email"):
            if send_html_email(admin["email"], "Daily Risk Summary - JhariaShield", html_content):
                success_count += 1
                
    # Audit log
    supabase_client.table("audit_logs").insert({
        "action": "DAILY_REPORT_GENERATED",
        "details": f"Summary dispatched to {success_count} admins."
    }).execute()

    print(f"Summary generated and sent to {success_count} admins.")

if __name__ == "__main__":
    generate_and_send_summary()

import os
import sys
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from datetime import datetime, timezone, timedelta
from dotenv import load_dotenv

sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'backend'))
from utils.supabase import supabase_client
from services.risk_engine import calculate_zone_risk

load_dotenv(os.path.join(os.path.dirname(__file__), '..', '.env'))

def notify_user_report_received(to_email):
    SMTP_USER = os.getenv("SMTP_USER")
    SMTP_PASS = os.getenv("SMTP_PASS")
    SMTP_FROM_EMAIL = os.getenv("SMTP_FROM_EMAIL")
    
    if not SMTP_USER or not SMTP_PASS or not to_email:
        return

    try:
        msg = MIMEMultipart()
        msg['From'] = SMTP_FROM_EMAIL
        msg['To'] = to_email
        msg['Subject'] = "Report Received - JhariaShield AI"
        body = "<p>Thank you for submitting a report. Our AI engine is currently cross-checking community data for your zone to ascertain danger levels. Stay safe.</p>"
        msg.attach(MIMEText(body, 'html'))

        with smtplib.SMTP(os.getenv("SMTP_HOST", "smtp.gmail.com"), int(os.getenv("SMTP_PORT", 587))) as server:
            server.starttls()
            server.login(SMTP_USER, SMTP_PASS)
            server.send_message(msg)
    except Exception as e:
        print(f"Failed to confirm report to user: {e}")

def verify_reports(zone_id: str, reporter_id: str = None):
    print(f"Cross-checking reports for zone: {zone_id}")
    two_hours_ago = (datetime.now(timezone.utc) - timedelta(hours=2)).isoformat()
    
    resp = supabase_client.table("reports") \
        .select("trust_score, submitted_by, status") \
        .eq("zone_id", zone_id) \
        .eq("status", "active") \
        .gte("created_at", two_hours_ago) \
        .execute()
        
    reports = resp.data or []
    count = len(reports)
    total_trust = sum(float(r.get("trust_score", 0.0) or 0.0) for r in reports)
    print(f"Found {count} recent reports with sum trust {total_trust}.")

    if count >= 3 and total_trust > 3.0:
        print("Threshold passed. Triggering Emergency Recalculation.")
        
        # We need the zone center to pass into the calculation
        zone_resp = supabase_client.table("zones").select("center_lat, center_lon").eq("id", zone_id).execute()
        if zone_resp.data:
            lat = zone_resp.data[0]["center_lat"]
            lon = zone_resp.data[0]["center_lon"]
            result = calculate_zone_risk(zone_id, lat, lon)
            
            # Post back to scores
            record = {
                "zone_id": result["zone_id"],
                "score": result["score"],
                "classification": result["classification"],
                "confidence": result["confidence"],
                "trend": result["trend"],
                "forecast_6h": result["forecast_6h"],
                "factor_fire": result["factor_fire"],
                "factor_aqi": result["factor_aqi"],
                "factor_reports": result["factor_reports"],
                "factor_weather": result["factor_weather"],
            }
            supabase_client.table("risk_scores").insert(record).execute()
            print(f"Calculated new score: {result['score']}")
            
            # Audit log
            supabase_client.table("audit_logs").insert({
                "action": "AUTOMATIC_RECALCULATION_TRIGGERED_BY_REPORTS",
                "details": f"Zone {zone_id} hit {count} active reports."
            }).execute()

    if reporter_id:
        user_resp = supabase_client.table("users").select("email").eq("id", reporter_id).execute()
        if user_resp.data and user_resp.data[0].get("email"):
            notify_user_report_received(user_resp.data[0]["email"])


if __name__ == "__main__":
    if len(sys.argv) > 1:
        verify_reports(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
    else:
        print("Requires zone_id")

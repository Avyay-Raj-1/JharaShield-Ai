import os
import sys
import json
import smtplib
from datetime import datetime, timezone, timedelta
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from twilio.rest import Client
from dotenv import load_dotenv

# Add backend to path so we can import supabase client
sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'backend'))
from utils.supabase import supabase_client

load_dotenv(os.path.join(os.path.dirname(__file__), '..', '.env'))

TWILIO_SID = os.getenv("TWILIO_ACCOUNT_SID")
TWILIO_TOKEN = os.getenv("TWILIO_AUTH_TOKEN")
TWILIO_PHONE_NUMBER = os.getenv("TWILIO_PHONE_NUMBER")

SMTP_HOST = os.getenv("SMTP_HOST")
SMTP_PORT = int(os.getenv("SMTP_PORT", 587))
SMTP_USER = os.getenv("SMTP_USER")
SMTP_PASS = os.getenv("SMTP_PASS")
SMTP_FROM_EMAIL = os.getenv("SMTP_FROM_EMAIL")

if TWILIO_SID and TWILIO_TOKEN:
    twilio_client = Client(TWILIO_SID, TWILIO_TOKEN)
else:
    twilio_client = None


def send_email(to_email, subject, body):
    if not SMTP_USER or not SMTP_PASS:
        print("SMTP credentials missing.")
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
        print(f"Failed to send email to {to_email}: {e}")
        return False


def send_whatsapp(to_number, message):
    if not twilio_client:
        print("Twilio client not configured.")
        return False
    
    # Twilio whatsapp numbers requires 'whatsapp:' prefix
    if not to_number.startswith("whatsapp:"):
        to_number = f"whatsapp:{to_number}"
    
    from_number = TWILIO_PHONE_NUMBER
    if not from_number.startswith("whatsapp:"):
        from_number = f"whatsapp:{from_number}"
        
    try:
        tw_msg = twilio_client.messages.create(
            from_=from_number,
            body=message,
            to=to_number
        )
        print(f"WhatsApp sent to {to_number}, SID: {tw_msg.sid}")
        return True
    except Exception as e:
        print(f"Failed to send WhatsApp to {to_number}: {e}")
        return False


def notify_danger(zone_id: str, score: float = None, is_escalation: bool = False):
    print(f"Starting Danger Alert Process for zone: {zone_id}")
    
    # 1. Deduplication Check (30 mins) unless it's an escalation
    if not is_escalation:
        thirty_mins_ago = (datetime.now(timezone.utc) - timedelta(minutes=30)).isoformat()
        recent_alerts = supabase_client.table("alerts") \
            .select("id, triggered_at") \
            .eq("zone_id", zone_id) \
            .gte("triggered_at", thirty_mins_ago) \
            .execute()
        
        if recent_alerts.data and len(recent_alerts.data) > 0:
            print("Skipping: Alert already sent within the last 30 minutes.")
            return {"status": "skipped", "reason": "recent_alert_exists"}

    # 2. Fetch Zone Details
    zone_resp = supabase_client.table("zones").select("name").eq("id", zone_id).execute()
    zone_name = zone_resp.data[0]["name"] if zone_resp.data else "Unknown Zone"

    # 3. Fetch Opted-in Users
    users_resp = supabase_client.table("users") \
        .select("id, email, phone_number") \
        .eq("zone_id", zone_id) \
        .eq("alert_opt_in", True) \
        .execute()
    
    users = users_resp.data or []
    if not users:
        print("No opted-in users found for this zone.")
        return {"status": "success", "recipients": 0}

    print(f"Found {len(users)} users. Dispatching alerts...")
    
    success_count = 0
    message_text = f"🚨 *JhariaShield DANGER ALERT* 🚨\nZone: {zone_name}\nRisk Level is CRITICAL. Please follow evacuation protocols or stay indoors if instructed. Stay safe."
    email_html = f"<h2>JhariaShield DANGER ALERT</h2><p><strong>Zone:</strong> {zone_name}</p><p>Risk Level is CRITICAL. Please follow standard emergency protocols.</p>"

    for user in users:
        sent = False
        # Send WhatsApp if phone exists
        if user.get("phone_number"):
            # Ensure number formatting for Twilio e.g. +91...
            if send_whatsapp(user["phone_number"], message_text):
                sent = True
        
        # Send Email if email exists
        if user.get("email"):
            if send_email(user["email"], f"URGENT: DANGER Alert for {zone_name}", email_html):
                sent = True
                
        if sent:
            success_count += 1

    # 4. Log Event
    supabase_client.table("alerts").insert({
        "zone_id": zone_id,
        "triggered_by": "system",
        "alert_type": "DANGER_ESCALATION" if is_escalation else "DANGER",
        "message": message_text,
        "channels": ["whatsapp", "email"],
        "recipients_count": len(users),
        "delivery_status": "sent" if success_count > 0 else "failed"
    }).execute()

    # 5. Log Audit
    supabase_client.table("audit_logs").insert({
        "action": "DANGER_ALERT_DISPATCHED",
        "user_id": None, # system action
        "details": json.dumps({"zone": zone_name, "zone_id": zone_id, "recipients": len(users), "successes": success_count})
    }).execute()

    print(f"Finished alert dispatch. Reached {success_count}/{len(users)} users.")
    return {"status": "success", "recipients": len(users), "success": success_count}


if __name__ == "__main__":
    if len(sys.argv) > 1:
        notify_danger(sys.argv[1])
    else:
        print("Please provide a zone_id")

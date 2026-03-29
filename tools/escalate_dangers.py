import os
import sys
from datetime import datetime, timezone, timedelta

sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'backend'))
from utils.supabase import supabase_client
from notify_danger import notify_danger


def escalate_dangers():
    print("Evaluating Escalation Conditions...")

    # 1. Fetch Zones currently in DANGER
    # Get the latest score for every active zone
    zones_resp = supabase_client.table("zones").select("id, is_active").eq("is_active", True).execute()
    zones = zones_resp.data or []

    escalations = 0
    now = datetime.now(timezone.utc)
    one_hour_ago = (now - timedelta(hours=1)).isoformat()
    two_hours_ago = (now - timedelta(hours=2)).isoformat()

    for z in zones:
        z_id = z["id"]
        
        # Latest score
        score_resp = supabase_client.table("risk_scores") \
            .select("classification, computed_at") \
            .eq("zone_id", z_id) \
            .order("computed_at", desc=True) \
            .limit(1) \
            .execute()

        if not score_resp.data:
            continue

        latest = score_resp.data[0]
        if latest.get("classification") != "DANGER":
            continue

        # Check if DANGER existed 2 hours ago (lingering threat check)
        # For simplicity, we assume if it's currently DANGER and no alert was sent
        # in the last hour, it needs escalation. It's safer to over-escalate than miss.
        
        # Has it been alerted within 1 hour?
        alert_resp = supabase_client.table("alerts") \
            .select("id") \
            .eq("zone_id", z_id) \
            .gte("triggered_at", one_hour_ago) \
            .execute()

        if alert_resp.data and len(alert_resp.data) > 0:
            print(f"Zone {z_id} already received an alert in the last hour. Skipping.")
            continue

        # If we got here, it's currently in DANGER and no alert was fired recently! Escalate.
        print(f"!!! ESCALATING DANGER TO ADMINS FOR ZONE {z_id} !!!")
        notify_danger(z_id, is_escalation=True)
        escalations += 1
        
    print(f"Escalation sweeps completed. {escalations} zones escalated.")

if __name__ == "__main__":
    escalate_dangers()

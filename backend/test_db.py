import os
import requests
import json

SUPABASE_URL = "https://ctyhkgajwsxmamoybabb.supabase.co"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN0eWhrZ2Fqd3N4bWFtb3liYWJiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ2NzQwMzEsImV4cCI6MjA5MDI1MDAzMX0.y8jmNBushB3muQneYJdClzF9Zm9h1FWl2b6aNbqu6X8"

headers = {
    "apikey": SUPABASE_KEY,
    "Authorization": f"Bearer {SUPABASE_KEY}",
    "Content-Type": "application/json"
}

def get_zone_id():
    resp = requests.get(f"{SUPABASE_URL}/rest/v1/zones?select=id&limit=1", headers=headers)
    zones = resp.json()
    if zones:
        return zones[0]["id"]
    return None

def get_user_id():
    # just fetching any user that has alert_opt_in=true
    resp = requests.get(f"{SUPABASE_URL}/rest/v1/users?select=*&alert_opt_in=eq.true&limit=1", headers=headers)
    users = resp.json()
    if users:
        return users[0]
    return None

if __name__ == "__main__":
    zone_id = get_zone_id()
    user = get_user_id()
    print(f"Zone ID: {zone_id}")
    print(f"User: {user}")

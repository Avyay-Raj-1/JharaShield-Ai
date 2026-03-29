import json
import urllib.request
import urllib.error

WEBHOOK_URL = "https://akayservices.app.n8n.cloud/webhook/danger-alert-webhook"

# Mock Supabase Payload
payload = {
    "type": "INSERT",
    "table": "risk_scores",
    "schema": "public",
    "record": {
        "id": "123e4567-e89b-12d3-a456-426614174000",
        "zone_id": "987e6543-e21b-12d3-a456-426614174000",
        "score": 95.5,
        "classification": "DANGER",
        "confidence": 0.92,
        "trend": "deteriorating"
    },
    "old_record": None
}

headers = {
    "Content-Type": "application/json"
}

req = urllib.request.Request(
    WEBHOOK_URL, 
    data=json.dumps(payload).encode("utf-8"), 
    headers=headers, 
    method="POST"
)

try:
    with urllib.request.urlopen(req) as response:
        print(f"Status Code: {response.getcode()}")
        print(f"Response Body: {response.read().decode('utf-8')}")
except urllib.error.HTTPError as e:
    print(f"HTTP Error: {e.code} - {e.reason}")
    print(f"Error Body: {e.read().decode('utf-8')}")
except urllib.error.URLError as e:
    print(f"URL Error: {e.reason}")

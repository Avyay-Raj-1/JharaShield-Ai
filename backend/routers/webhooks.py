import os
import sys
import subprocess
from fastapi import APIRouter, HTTPException, BackgroundTasks
from pydantic import BaseModel
from typing import Optional, Dict, Any

router = APIRouter(prefix="/webhooks", tags=["webhooks"])

class SupabaseWebhookPayload(BaseModel):
    type: str # INSERT, UPDATE
    table: str
    record: Dict[str, Any]
    schema: Optional[str] = "public"
    old_record: Optional[Dict[str, Any]] = None

def trigger_notify_danger_tool(zone_id: str):
    script_path = os.path.join(os.path.dirname(__file__), '..', '..', 'tools', 'notify_danger.py')
    try:
        subprocess.run([sys.executable, script_path, zone_id], check=True)
    except subprocess.CalledProcessError as e:
        print(f"Tool notify_danger failed: {e}")

def trigger_verify_reports_tool(zone_id: str, reporter_id: str):
    script_path = os.path.join(os.path.dirname(__file__), '..', '..', 'tools', 'verify_reports.py')
    try:
        subprocess.run([sys.executable, script_path, zone_id, str(reporter_id)], check=True)
    except subprocess.CalledProcessError as e:
        print(f"Tool verify_reports failed: {e}")

@router.post("/danger-alert")
async def handle_danger_alert(payload: SupabaseWebhookPayload, background_tasks: BackgroundTasks):
    """
    Called by Supabase when a new 'DANGER' risk_score is inserted.
    Triggers Workflow 1 via the notify_danger tool.
    """
    if payload.table != "risk_scores" or payload.type != "INSERT":
        return {"status": "ignored", "reason": "Not an INSERT on risk_scores"}
        
    record = payload.record
    if record.get("classification") != "DANGER":
        return {"status": "ignored", "reason": "Not DANGER classification"}
        
    zone_id = record.get("zone_id")
    if not zone_id:
        raise HTTPException(status_code=400, detail="Missing zone_id")

    # Delegate execution to deterministic tool
    background_tasks.add_task(trigger_notify_danger_tool, zone_id)
    return {"status": "Tool Execution Queued", "tool": "notify_danger"}

@router.post("/new-report")
async def handle_new_report(payload: SupabaseWebhookPayload, background_tasks: BackgroundTasks):
    """
    Called by Supabase when a new incident report is inserted.
    Triggers Workflow 3 via the verify_reports tool.
    """
    if payload.table != "reports" or payload.type != "INSERT":
        return {"status": "ignored", "reason": "Not an INSERT on reports"}

    record = payload.record
    zone_id = record.get("zone_id")
    reporter_id = record.get("user_id") # Note user_id was submitted
    
    if not zone_id:
        return {"status": "ignored", "reason": "Missing zone_id"}

    background_tasks.add_task(trigger_verify_reports_tool, zone_id, reporter_id)
    return {"status": "Tool Execution Queued", "tool": "verify_reports"}

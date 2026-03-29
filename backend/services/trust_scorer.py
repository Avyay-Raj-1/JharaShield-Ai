"""
Trust scoring for incident reports per PRD Section 5.2.
"""
from utils.supabase import supabase_client
from datetime import datetime, timezone, timedelta


def compute_trust_score(
    is_anonymous: bool,
    user_trust_level: float,
    zone_id: str | None,
    severity: str,
) -> float:
    """
    Compute a trust score for an incoming report.
    
    Rules from PRD:
      - Verified user: 1.0x weight
      - Anonymous user: 0.5x weight
      - Corroborated by 3+ reports in same area: 1.5x weight
      - Severity multiplier: mild=1.0, moderate=1.5, severe=2.0
    """
    # Base weight
    if is_anonymous:
        base = 0.5
    else:
        base = min(user_trust_level, 2.0)  # Capped at 2.0

    # Severity multiplier
    sev_map = {"mild": 1.0, "moderate": 1.5, "severe": 2.0}
    severity_mult = sev_map.get(severity, 1.0)

    # Corroboration check
    corroboration_mult = 1.0
    if zone_id:
        cutoff = (datetime.now(timezone.utc) - timedelta(hours=2)).isoformat()
        try:
            resp = supabase_client.table("reports") \
                .select("id", count="exact") \
                .eq("zone_id", zone_id) \
                .eq("status", "active") \
                .gte("created_at", cutoff) \
                .execute()
            recent_count = resp.count or 0
            if recent_count >= 3:
                corroboration_mult = 1.5
        except Exception:
            pass  # On failure, skip corroboration boost

    trust_score = base * severity_mult * corroboration_mult
    return min(trust_score, 2.0)  # Cap at 2.0

import math

def haversine(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate the great-circle distance between two points on Earth (in km)."""
    R = 6371.0  # Earth's radius in km
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(dlon / 2) ** 2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c


def find_zone_for_coords(lat: float, lon: float, zones: list) -> dict | None:
    """Find the nearest zone for given coordinates.
    zones: list of dicts with keys 'id', 'center_lat', 'center_lon'.
    Returns the closest zone dict, or None if no zones.
    """
    if not zones:
        return None
    closest = None
    min_dist = float('inf')
    for z in zones:
        d = haversine(lat, lon, z["center_lat"], z["center_lon"])
        if d < min_dist:
            min_dist = d
            closest = z
    return closest


def coords_in_bbox(lat: float, lon: float, bbox: dict) -> bool:
    """Check if coordinates fall within a bounding box.
    bbox: dict with keys 'min_lat', 'max_lat', 'min_lon', 'max_lon'.
    """
    return (bbox["min_lat"] <= lat <= bbox["max_lat"] and
            bbox["min_lon"] <= lon <= bbox["max_lon"])


# Jharia region bounding box (approx)
JHARIA_BBOX = {
    "min_lat": 23.70,
    "max_lat": 23.85,
    "min_lon": 86.30,
    "max_lon": 86.55,
}

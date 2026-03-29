"use client";

import { useEffect, useState, useCallback } from "react";
import { MapContainer, TileLayer, Circle, Popup, useMap, Marker } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { X, Flame, Wind, ClipboardList, CloudSun, Hospital, AlertTriangle, Crosshair, HelpCircle, AlertCircle, MapPin, Pickaxe } from "lucide-react";

// Fix default marker icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
    iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
    shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

const API = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

interface Zone {
    zone_id: string;
    zone_name: string;
    center_lat: number;
    center_lon: number;
    risk_score: number;
    classification: "SAFE" | "WARNING" | "DANGER";
    last_updated: string;
}

interface FirePoint {
    lat: number;
    lon: number;
    intensity: number;
}

const colorMap: Record<string, string> = {
    SAFE: "#10B981", // Emerald-500
    WARNING: "#F59E0B", // Amber-500
    DANGER: "#EF4444", // Red-500
};

const bgMap: Record<string, string> = {
    SAFE: "rgba(16, 185, 129, 0.1)",
    WARNING: "rgba(245, 158, 11, 0.1)",
    DANGER: "rgba(239, 68, 68, 0.1)",
};

const createPulseIcon = (color: string) => {
    return L.divIcon({
        className: 'custom-pulse-icon',
        html: `
            <div style="position: relative; width: 24px; height: 24px;">
                <div style="position: absolute; width: 100%; height: 100%; border-radius: 50%; animation: custom-ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite; background-color: ${color}; opacity: 0.75;"></div>
                <div style="position: relative; width: 12px; height: 12px; background-color: ${color}; top: 6px; left: 6px; border-radius: 50%; box-shadow: 0 0 10px ${color}"></div>
            </div>
        `,
        iconSize: [24, 24],
        iconAnchor: [12, 12]
    });
};

const coalfields = [
    { name: "Jharia Fire Zone - 1", lat: 23.74, lon: 86.41 },
    { name: "Lodna Colliery", lat: 23.72, lon: 86.43 },
    { name: "Kusunda Opencast", lat: 23.77, lon: 86.38 },
    { name: "Bastacola Colliery", lat: 23.76, lon: 86.42 },
];

function ZoneDetailPanel({ zone, onClose }: { zone: Zone | null; onClose: () => void }) {
    const [details, setDetails] = useState<any>(null);

    useEffect(() => {
        if (!zone) return;
        fetch(`${API}/v1/risk/zone/${zone.zone_id}`)
            .then(r => r.json())
            .then(setDetails)
            .catch(() => { });
    }, [zone]);

    if (!zone) return null;

    return (
        <div className="absolute bottom-4 left-4 right-4 md:left-[unset] md:right-4 md:w-96 z-[1000] bg-slate-900/90 backdrop-blur-xl rounded-2xl shadow-2xl p-6 border border-white/10"
            style={{ borderTop: `4px solid ${colorMap[zone.classification]}` }}>
            <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-white transition">
                <X className="w-5 h-5"/>
            </button>
            <div className="flex items-center gap-3 mb-4">
                <span className="px-3 py-1 rounded-full text-white text-xs font-bold tracking-wider" style={{ background: colorMap[zone.classification] }}>
                    {zone.classification}
                </span>
                <h3 className="text-xl font-bold text-white">{zone.zone_name}</h3>
            </div>
            <div className="text-4xl font-extrabold mb-4 flex items-baseline gap-2" style={{ color: colorMap[zone.classification] }}>
                {zone.risk_score}<span className="text-sm font-medium text-slate-500 uppercase">/100 Risk</span>
            </div>
            {details ? (
                <>
                    <p className="text-sm text-slate-400 mb-4 pb-4 border-b border-white/10">Trend: <span className="text-white capitalize">{details.trend || "stable"}</span> • Forecast 6h: <span className="text-white">{details.forecast_6h ?? "N/A"}</span></p>
                    <div className="grid grid-cols-2 gap-3 text-sm mb-4">
                        <div className="bg-slate-800/50 p-3 rounded-xl border border-white/5 flex flex-col gap-1">
                            <span className="flex items-center gap-1 text-slate-400 text-xs"><Flame className="w-3 h-3 text-orange-500"/> Fire</span>
                            <span className="text-white font-medium">{details.factors?.fire_proximity ?? 0}</span>
                        </div>
                        <div className="bg-slate-800/50 p-3 rounded-xl border border-white/5 flex flex-col gap-1">
                            <span className="flex items-center gap-1 text-slate-400 text-xs"><Wind className="w-3 h-3 text-cyan-400"/> AQI</span>
                            <span className="text-white font-medium">{details.factors?.aqi ?? 0}</span>
                        </div>
                        <div className="bg-slate-800/50 p-3 rounded-xl border border-white/5 flex flex-col gap-1">
                            <span className="flex items-center gap-1 text-slate-400 text-xs"><ClipboardList className="w-3 h-3 text-purple-400"/> Reports</span>
                            <span className="text-white font-medium">{details.factors?.active_reports ?? 0}</span>
                        </div>
                        <div className="bg-slate-800/50 p-3 rounded-xl border border-white/5 flex flex-col gap-1">
                            <span className="flex items-center gap-1 text-slate-400 text-xs"><CloudSun className="w-3 h-3 text-yellow-400"/> Weather</span>
                            <span className="text-white font-medium">{details.factors?.weather ?? 0}</span>
                        </div>
                    </div>
                    {details.nearest_shelter && (
                        <div className="bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-xl text-sm mb-4">
                            <div className="flex items-center gap-2 text-emerald-400 font-bold mb-1"><Hospital className="w-4 h-4"/> Nearest Shelter</div>
                            <div className="text-white font-medium">{details.nearest_shelter.name} <span className="text-emerald-500">({details.nearest_shelter.distance_km} km)</span></div>
                            <div className="text-slate-400 text-xs mt-1">{details.nearest_shelter.address}</div>
                        </div>
                    )}
                    {details.recommended_action && (
                        <div className="mt-2 p-3 rounded-xl text-sm font-bold flex items-start gap-2" style={{ background: bgMap[zone.classification], color: colorMap[zone.classification] }}>
                            <AlertTriangle className="w-5 h-5 shrink-0"/> 
                            <span>{details.recommended_action.replace(/_/g, " ")}</span>
                        </div>
                    )}
                </>
            ) : (
                <div className="animate-pulse space-y-4">
                    <div className="h-4 bg-slate-800 rounded w-3/4"></div>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="h-16 bg-slate-800 rounded-xl"></div>
                        <div className="h-16 bg-slate-800 rounded-xl"></div>
                    </div>
                </div>
            )}
        </div>
    );
}

function LocationButton() {
    const map = useMap();
    return (
        <button
            onClick={() => {
                navigator.geolocation?.getCurrentPosition(pos => {
                    map.flyTo([pos.coords.latitude, pos.coords.longitude], 14);
                });
            }}
            className="absolute bottom-6 right-3 z-[1000] bg-slate-900 border border-slate-700 text-white shadow-xl rounded-xl w-12 h-12 flex flex-col items-center justify-center hover:bg-slate-800 transition"
            title="My Location"
        >
            <Crosshair className="w-5 h-5"/>
        </button>
    );
}

export default function RiskMap() {
    const [zones, setZones] = useState<Zone[]>([]);
    const [firePoints, setFirePoints] = useState<FirePoint[]>([]);
    const [selectedZone, setSelectedZone] = useState<Zone | null>(null);
    const [layers, setLayers] = useState({ zones: true, fires: true, heatmap: false, mines: true });

    const fetchData = useCallback(async () => {
        try {
            const [mapResp, heatResp] = await Promise.all([
                fetch(`${API}/v1/risk/map`).then(r => r.json()),
                fetch(`${API}/v1/risk/heatmap`).then(r => r.json()),
            ]);
            setZones(mapResp.zones || []);
            setFirePoints(heatResp.points || []);
        } catch (e) {
            console.error("Failed to fetch map data:", e);
        }
    }, []);

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 60000); // Refresh every minute
        return () => clearInterval(interval);
    }, [fetchData]);

    const center: [number, number] = [23.75, 86.42]; // Jharia center

    return (
        <div className="h-[calc(100vh-64px)] w-full relative bg-slate-950 font-sans">
            <style jsx global>{`
                @keyframes custom-ping {
                    75%, 100% {
                        transform: scale(3) !important;
                        opacity: 0 !important;
                    }
                }
                .leaflet-popup-content-wrapper {
                    background-color: #0f172a;
                    color: white;
                    border: 1px solid rgba(255,255,255,0.1);
                    border-radius: 12px;
                }
                .leaflet-popup-tip {
                    background-color: #0f172a;
                    border: 1px solid rgba(255,255,255,0.1);
                }
                .leaflet-container {
                    background-color: #020617;
                }
            `}</style>

            {/* Layer toggles */}
            <div className="absolute top-4 right-4 z-[1000] bg-slate-900/90 backdrop-blur border border-white/10 rounded-xl shadow-2xl p-4 space-y-3 text-sm text-slate-300">
                <div className="font-bold text-white mb-2 pb-2 border-b border-white/10 flex items-center gap-2"><MapPin className="w-4 h-4 text-blue-400"/> Map Layers</div>
                <label className="flex items-center gap-3 cursor-pointer hover:text-white transition">
                    <input type="checkbox" className="accent-blue-500 w-4 h-4 cursor-pointer" checked={layers.zones} onChange={e => setLayers(p => ({ ...p, zones: e.target.checked }))} />
                    Risk Zones
                </label>
                <label className="flex items-center gap-3 cursor-pointer hover:text-white transition">
                    <input type="checkbox" className="accent-orange-500 w-4 h-4 cursor-pointer" checked={layers.fires} onChange={e => setLayers(p => ({ ...p, fires: e.target.checked }))} />
                    <Flame className="w-4 h-4 text-orange-500"/>
                    Fire Hotspots
                </label>
                <label className="flex items-center gap-3 cursor-pointer hover:text-white transition">
                    <input type="checkbox" className="accent-slate-500 w-4 h-4 cursor-pointer" checked={layers.mines} onChange={e => setLayers(p => ({ ...p, mines: e.target.checked }))} />
                    <Pickaxe className="w-4 h-4 text-slate-400"/>
                    Mining Operations
                </label>
            </div>

            {/* Legend */}
            <div className="absolute bottom-6 mx-auto left-4 z-[1000] bg-slate-900/90 backdrop-blur rounded-xl shadow-2xl p-4 text-xs space-y-3 border border-white/10">
                <div className="font-bold text-white uppercase tracking-wider flex items-center gap-2"><HelpCircle className="w-4 h-4 text-slate-400"/> Risk Legend</div>
                <div className="flex items-center gap-3 text-slate-300"><span className="w-4 h-4 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]"></span> SAFE (0-39)</div>
                <div className="flex items-center gap-3 text-slate-300"><span className="w-4 h-4 rounded-full bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]"></span> WARNING (40-69)</div>
                <div className="flex items-center gap-3 text-slate-300"><span className="w-4 h-4 rounded-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]"></span> DANGER (70-100)</div>
                <div className="mt-2 pt-2 border-t border-white/10 flex items-center gap-3 text-slate-300">
                    <span className="w-4 h-4 rounded-full bg-orange-500 shadow-lg relative flex items-center justify-center">
                         <span className="absolute inset-0 bg-orange-500 rounded-full opacity-75" style={{ animation: 'custom-ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite' }}></span>
                    </span> 
                    NASA Active Fire
                </div>
            </div>

            <MapContainer center={center} zoom={13} className="h-full w-full">
                {/* Use an eye-friendly voyager map for better UX, contrasting with dark overlays */}
                <TileLayer
                    attribution='&copy; <a href="https://carto.com/">CartoDB</a>'
                    url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                />
                <LocationButton />

                {/* Risk zone circles */}
                {layers.zones && zones.map((zone) => (
                    <Circle
                        key={zone.zone_id}
                        center={[zone.center_lat, zone.center_lon]}
                        radius={500}
                        pathOptions={{
                            color: colorMap[zone.classification],
                            fillColor: colorMap[zone.classification],
                            fillOpacity: 0.15,
                            weight: 2,
                            dashArray: "5, 5"
                        }}
                        eventHandlers={{ click: () => setSelectedZone(zone) }}
                    >
                        <Popup>
                            <div className="font-bold text-white mb-1">{zone.zone_name}</div>
                            <div className="text-slate-400 capitalize">{zone.classification.toLowerCase()} — <span className="text-white">{zone.risk_score}/100</span></div>
                        </Popup>
                    </Circle>
                ))}

                {/* NASA FIRMS fire markers (Custom glowing pulse icon) */}
                {layers.fires && firePoints.map((fp, i) => (
                    <Marker
                        key={`fire-${i}`}
                        position={[fp.lat, fp.lon]}
                        icon={createPulseIcon("#f97316")}
                    >
                        <Popup>
                            <div className="flex items-center gap-2 font-bold text-orange-400 mb-1"><AlertCircle className="w-4 h-4"/> NASA FIRMS</div>
                            <div className="text-slate-300">Intensity: <span className="text-white">{(fp.intensity * 100).toFixed(0)}%</span></div>
                        </Popup>
                    </Marker>
                ))}

                {/* Mining operation static markers */}
                {layers.mines && coalfields.map((mine, i) => (
                    <Marker
                        key={`mine-${i}`}
                        position={[mine.lat, mine.lon]}
                        icon={L.divIcon({
                            className: 'custom-mine-icon',
                            html: '<div style="background: #334155; padding: 4px; border-radius: 50%; border: 2px solid #94a3b8; display: flex; align-items: center; justify-content: center; width: 28px; height: 28px; box-shadow: 0 4px 6px rgba(0,0,0,0.3);"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#e2e8f0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.531 12.469 11.3 15.7A1.5 1.5 0 0 1 9.18 15.7l-4.594-4.594a1.5 1.5 0 0 1 0-2.122L7.8 5.8a1.5 1.5 0 0 1 2.122 0l4.594 4.594a1.5 1.5 0 0 1 0 2.122Z"/><path d="m14.531 12.469 4.594 4.594a1.5 1.5 0 0 1 0 2.12l-1.06 1.06a1.5 1.5 0 0 1-2.122 0l-4.594-4.594"/><path d="m2 22 5-5"/></svg></div>',
                            iconSize: [28, 28],
                            iconAnchor: [14, 14]
                        })}
                    >
                        <Popup>
                            <div className="flex items-center gap-2 font-bold text-slate-300 mb-1"><Pickaxe className="w-4 h-4"/> Mining Unit</div>
                            <div className="text-white font-medium">{mine.name}</div>
                        </Popup>
                    </Marker>
                ))}
            </MapContainer>

            <ZoneDetailPanel zone={selectedZone} onClose={() => setSelectedZone(null)} />
        </div>
    );
}

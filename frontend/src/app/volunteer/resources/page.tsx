"use client";

import { useState, useEffect } from "react";
import { Home, Hospital, Thermometer, ShieldAlert, MapPin, Phone } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

export default function VolunteerResourcesPage() {
    const [resources, setResources] = useState<any[]>([]);

    useEffect(() => {
        // Default to Jharia center if no geolocation
        const loadResources = async () => {
            let lat = 23.75, lon = 86.42;
            try {
                const pos = await new Promise<GeolocationPosition>((res, rej) => {
                    navigator.geolocation?.getCurrentPosition(res, rej, { timeout: 5000 });
                });
                lat = pos.coords.latitude;
                lon = pos.coords.longitude;
            } catch { }

            fetch(`${API}/v1/resources?lat=${lat}&lon=${lon}&radius_km=20`)
                .then(r => r.json())
                .then(d => setResources(d.resources || []))
                .catch(console.error);
        };
        loadResources();
    }, []);

    const typeIcons: Record<string, React.ReactNode> = {
        shelter: <Home className="w-8 h-8 text-blue-500"/>, hospital: <Hospital className="w-8 h-8 text-red-500"/>, fire_station: <Thermometer className="w-8 h-8 text-orange-500"/>, police: <ShieldAlert className="w-8 h-8 text-blue-700"/>,
    };

    return (
        <div className="p-6 space-y-4">
            <h1 className="text-2xl font-bold">Emergency Resources</h1>
            <p className="text-gray-500 text-sm">Shelters, hospitals, and emergency services near you.</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {resources.map((r: any, i: number) => (
                    <div key={i} className="bg-white p-4 rounded-xl shadow hover:shadow-md transition">
                        <div className="flex items-center gap-3 mb-2">
                            <span>{typeIcons[r.type] || <MapPin className="w-8 h-8 text-gray-500"/>}</span>
                            <div>
                                <h3 className="font-semibold">{r.name}</h3>
                                <p className="text-xs text-gray-500 capitalize">{r.type?.replace(/_/g, " ")}</p>
                            </div>
                            <span className="ml-auto text-sm font-bold text-blue-600">{r.distance_km} km</span>
                        </div>
                        <p className="text-sm text-gray-600">{r.address}</p>
                        {r.contact_phone && <p className="text-sm text-blue-600 mt-1 flex items-center gap-1"><Phone className="w-3 h-3" /> {r.contact_phone}</p>}
                        {r.capacity && <p className="text-xs text-gray-400 mt-1">Capacity: {r.capacity}</p>}
                        <span className={`inline-block mt-2 px-2 py-0.5 rounded text-xs ${r.is_operational ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                            {r.is_operational ? "Operational" : "Closed"}
                        </span>
                    </div>
                ))}
                {resources.length === 0 && <div className="col-span-2 text-center text-gray-400 py-12">Loading resources...</div>}
            </div>
        </div>
    );
}

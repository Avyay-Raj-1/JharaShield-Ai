"use client";

import { useState, useEffect } from "react";
import { Flame, Wind, Mountain, CheckCircle2, AlertTriangle, ClipboardList, MapPin } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

export default function VolunteerIncidentsPage() {
    const [reports, setReports] = useState<any[]>([]);
    const [filter, setFilter] = useState("active");

    useEffect(() => {
        fetch(`${API}/v1/reports?status=${filter}&limit=50`)
            .then(r => r.json())
            .then(d => setReports(d.reports || []))
            .catch(console.error);
    }, [filter]);

    const typeIcons: Record<string, React.ReactNode> = {
        fire_visible: <Flame className="w-6 h-6 text-orange-500" />, gas_smell: <Wind className="w-6 h-6 text-blue-500" />, ground_cracking: <Mountain className="w-6 h-6 text-amber-700" />,
        breathing_difficulty: <Wind className="w-6 h-6 text-purple-500" />, subsidence: <AlertTriangle className="w-6 h-6 text-red-500" />, other: <ClipboardList className="w-6 h-6 text-gray-500" />,
    };

    return (
        <div className="p-6 space-y-4">
            <h1 className="text-2xl font-bold">Incident Task Queue</h1>
            <p className="text-gray-500 text-sm">Review and investigate active incidents in your zone.</p>

            <div className="flex gap-2">
                {["active", "investigating", "resolved"].map(s => (
                    <button key={s} onClick={() => setFilter(s)} className={`px-3 py-1.5 rounded-lg text-sm capitalize ${filter === s ? "bg-blue-600 text-white" : "bg-gray-100 hover:bg-gray-200"}`}>
                        {s}
                    </button>
                ))}
            </div>

            <div className="space-y-3">
                {reports.map((r: any, i: number) => (
                    <div key={i} className="bg-white p-4 rounded-xl shadow border-l-4 border-${r.severity === 'severe' ? 'red' : r.severity === 'moderate' ? 'yellow' : 'green'}-500"
                        style={{ borderColor: r.severity === "severe" ? "#EF4444" : r.severity === "moderate" ? "#EAB308" : "#22C55E" }}>
                        <div className="flex items-start justify-between">
                            <div className="flex items-center gap-2">
                                <span>{typeIcons[r.incident_type] || <ClipboardList className="w-6 h-6 text-gray-400" />}</span>
                                <div>
                                    <p className="font-semibold capitalize">{r.incident_type?.replace(/_/g, " ")}</p>
                                    <p className="text-xs text-gray-500">{new Date(r.created_at).toLocaleString()}</p>
                                </div>
                            </div>
                            <span className={`px-2 py-0.5 rounded text-xs font-medium ${r.severity === "severe" ? "bg-red-100 text-red-700" : r.severity === "moderate" ? "bg-yellow-100 text-yellow-700" : "bg-green-100 text-green-700"}`}>
                                {r.severity}
                            </span>
                        </div>
                        <p className="text-sm text-gray-600 mt-2">{r.description}</p>
                        <div className="text-xs text-gray-400 mt-2 flex items-center gap-1"><MapPin className="w-3 h-3"/> {r.latitude?.toFixed(4)}, {r.longitude?.toFixed(4)} • Trust: {r.trust_score?.toFixed(1)}</div>
                    </div>
                ))}
                {reports.length === 0 && <div className="text-center text-gray-400 py-12">No {filter} incidents</div>}
            </div>
        </div>
    );
}

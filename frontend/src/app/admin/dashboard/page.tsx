"use client";

import { useState, useEffect } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from "recharts";
import { AlertCircle, AlertTriangle, CheckCircle2, Megaphone } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

const colorMap: Record<string, string> = { SAFE: "#22C55E", WARNING: "#EAB308", DANGER: "#EF4444" };

function StatCard({ title, value, icon, color }: { title: string; value: string | number; icon: React.ReactNode; color: string }) {
    return (
        <div className="bg-white p-5 rounded-xl shadow border-l-4" style={{ borderColor: color }}>
            <div className="flex justify-between items-center">
                <div>
                    <p className="text-sm text-gray-500">{title}</p>
                    <p className="text-2xl font-bold mt-1" style={{ color }}>{value}</p>
                </div>
                <span className="text-3xl">{icon}</span>
            </div>
        </div>
    );
}

export default function AdminDashboard() {
    const [zones, setZones] = useState<any[]>([]);
    const [alerts, setAlerts] = useState<any[]>([]);
    const [reports, setReports] = useState<any[]>([]);

    useEffect(() => {
        Promise.all([
            fetch(`${API}/v1/risk/map`).then(r => r.json()),
            fetch(`${API}/v1/alerts`).then(r => r.json()),
            fetch(`${API}/v1/reports`).then(r => r.json()),
        ]).then(([mapData, alertData, reportData]) => {
            setZones(mapData.zones || []);
            setAlerts(alertData.alerts || []);
            setReports(reportData.reports || []);
        }).catch(console.error);
    }, []);

    const dangerCount = zones.filter(z => z.classification === "DANGER").length;
    const warningCount = zones.filter(z => z.classification === "WARNING").length;
    const safeCount = zones.filter(z => z.classification === "SAFE").length;

    // Chart data from zones
    const zoneChartData = zones.map(z => ({
        name: z.zone_name?.replace("Jharia ", "").replace("Dhanbad ", "") || z.zone_id.slice(0, 6),
        score: z.risk_score,
        classification: z.classification,
    }));

    // AQI Ranking
    const aqiRanking = [...zones].sort((a, b) => (b.factor_aqi || 0) - (a.factor_aqi || 0)).slice(0, 5);

    return (
        <div className="p-6 space-y-6">
            <h1 className="text-2xl font-bold text-gray-900">Command Center Dashboard</h1>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <StatCard title="Danger Zones" value={dangerCount} icon={<AlertCircle className="w-8 h-8"/>} color="#EF4444" />
                <StatCard title="Warning Zones" value={warningCount} icon={<AlertTriangle className="w-8 h-8"/>} color="#EAB308" />
                <StatCard title="Safe Zones" value={safeCount} icon={<CheckCircle2 className="w-8 h-8"/>} color="#22C55E" />
                <StatCard title="Total Alerts" value={alerts.length} icon={<Megaphone className="w-8 h-8"/>} color="#3B82F6" />
            </div>

            {/* Zone Risk Score Bar Chart & AQI Leaderboard */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white p-5 rounded-xl shadow">
                    <h3 className="text-lg font-bold mb-4 text-gray-800">Risk Scores by Zone</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={zoneChartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                            <XAxis dataKey="name" angle={-45} textAnchor="end" height={80} tick={{ fontSize: 10 }} />
                            <YAxis domain={[0, 100]} />
                            <Tooltip />
                            <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                                {zoneChartData.map((entry, i) => (
                                    <Cell key={i} fill={colorMap[entry.classification] || "#94a3b8"} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                <div className="bg-white p-5 rounded-xl shadow border-t-4 border-purple-500">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-bold text-gray-800">Air Quality Ranking</h3>
                        <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full font-bold">WORST FIRST</span>
                    </div>
                    <div className="space-y-4">
                        {aqiRanking.map((z, i) => (
                            <div key={z.zone_id} className="flex items-center gap-4 group hover:bg-slate-50 p-2 rounded-lg transition-all">
                                <div className="text-2xl font-black text-slate-200 group-hover:text-purple-200 transition-colors w-6">
                                    {i + 1}
                                </div>
                                <div className="flex-1">
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="font-bold text-sm text-slate-700">{z.zone_name}</span>
                                        <span className="text-xs font-mono font-bold text-purple-600">AQI: {z.factor_aqi || 0}</span>
                                    </div>
                                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                                        <div 
                                            className="h-full bg-gradient-to-r from-purple-400 to-purple-600 transition-all duration-1000"
                                            style={{ width: `${Math.min((z.factor_aqi || 0) / 0.8 * 100, 100)}%` }}
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Recent Reports Table */}
            <div className="bg-white p-5 rounded-xl shadow">
                <h3 className="text-lg font-bold mb-4 text-gray-800">Recent Reports ({reports.length})</h3>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="p-3 text-left font-medium text-gray-600">Type</th>
                                <th className="p-3 text-left font-medium text-gray-600">Severity</th>
                                <th className="p-3 text-left font-medium text-gray-600">Trust</th>
                                <th className="p-3 text-left font-medium text-gray-600">Status</th>
                                <th className="p-3 text-left font-medium text-gray-600">Time</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {reports.slice(0, 10).map((r: any, i: number) => (
                                <tr key={i} className="hover:bg-gray-50">
                                    <td className="p-3 capitalize">{r.incident_type?.replace(/_/g, " ")}</td>
                                    <td className="p-3">
                                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${r.severity === "severe" ? "bg-red-100 text-red-700" : r.severity === "moderate" ? "bg-yellow-100 text-yellow-700" : "bg-green-100 text-green-700"}`}>
                                            {r.severity}
                                        </span>
                                    </td>
                                    <td className="p-3">{r.trust_score?.toFixed(1)}</td>
                                    <td className="p-3 capitalize">{r.status}</td>
                                    <td className="p-3 text-gray-500">{new Date(r.created_at).toLocaleString()}</td>
                                </tr>
                            ))}
                            {reports.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-gray-400">No reports yet</td></tr>}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Recent Alerts */}
            <div className="bg-white p-5 rounded-xl shadow">
                <h3 className="text-lg font-bold mb-4 text-gray-800">Alert Log ({alerts.length})</h3>
                {alerts.length === 0 ? (
                    <p className="text-gray-400 text-center py-8">No alerts dispatched yet</p>
                ) : (
                    <div className="space-y-2">
                        {alerts.slice(0, 10).map((a: any, i: number) => (
                            <div key={i} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                                <span className={`px-2 py-0.5 rounded text-xs font-bold text-white ${a.alert_type === "DANGER" ? "bg-red-500" : "bg-yellow-500"}`}>
                                    {a.alert_type}
                                </span>
                                <span className="text-sm flex-1">{a.message?.slice(0, 80)}...</span>
                                <span className="text-xs text-gray-400">{new Date(a.triggered_at).toLocaleString()}</span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

"use client";

import { useState, useEffect } from "react";

const API = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

export default function AdminAlertsPage() {
    const [alerts, setAlerts] = useState<any[]>([]);
    const [manualZone, setManualZone] = useState("");
    const [manualMsg, setManualMsg] = useState("");
    const [zones, setZones] = useState<any[]>([]);

    useEffect(() => {
        fetch(`${API}/v1/alerts`).then(r => r.json()).then(d => setAlerts(d.alerts || [])).catch(console.error);
        fetch(`${API}/v1/risk/map`).then(r => r.json()).then(d => setZones(d.zones || [])).catch(console.error);
    }, []);

    const triggerManualAlert = async () => {
        if (!manualZone) return;
        try {
            await fetch(`${API}/v1/alerts/manual?zone_id=${manualZone}&alert_type=WARNING&custom_message=${encodeURIComponent(manualMsg)}`, {
                method: "POST",
            });
            alert("Alert queued!");
            setManualMsg("");
        } catch (e) {
            alert("Failed to send alert");
        }
    };

    return (
        <div className="p-6 space-y-6">
            <h1 className="text-2xl font-bold">Alert Management</h1>

            <div className="bg-white p-5 rounded-xl shadow">
                <h3 className="font-bold mb-3">Send Manual Alert</h3>
                <div className="flex gap-3 items-end">
                    <div className="flex-1">
                        <label className="text-sm text-gray-600">Zone</label>
                        <select value={manualZone} onChange={e => setManualZone(e.target.value)} className="w-full border rounded-lg p-2">
                            <option value="">Select zone</option>
                            {zones.map((z: any) => <option key={z.zone_id} value={z.zone_id}>{z.zone_name}</option>)}
                        </select>
                    </div>
                    <div className="flex-1">
                        <label className="text-sm text-gray-600">Message</label>
                        <input value={manualMsg} onChange={e => setManualMsg(e.target.value)} className="w-full border rounded-lg p-2" placeholder="Custom alert message..." />
                    </div>
                    <button onClick={triggerManualAlert} className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700">Send Alert</button>
                </div>
            </div>

            <div className="bg-white p-5 rounded-xl shadow">
                <h3 className="font-bold mb-4">Alert History ({alerts.length})</h3>
                <table className="w-full text-sm">
                    <thead className="bg-gray-50"><tr>
                        <th className="p-3 text-left">Type</th><th className="p-3 text-left">Message</th>
                        <th className="p-3 text-left">Status</th><th className="p-3 text-left">Time</th>
                    </tr></thead>
                    <tbody className="divide-y">
                        {alerts.map((a: any, i: number) => (
                            <tr key={i} className="hover:bg-gray-50">
                                <td className="p-3"><span className={`px-2 py-0.5 rounded text-xs font-bold text-white ${a.alert_type === "DANGER" ? "bg-red-500" : "bg-yellow-500"}`}>{a.alert_type}</span></td>
                                <td className="p-3 max-w-xs truncate">{a.message}</td>
                                <td className="p-3 capitalize">{a.delivery_status}</td>
                                <td className="p-3 text-gray-500">{new Date(a.triggered_at).toLocaleString()}</td>
                            </tr>
                        ))}
                        {alerts.length === 0 && <tr><td colSpan={4} className="p-8 text-center text-gray-400">No alerts yet</td></tr>}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

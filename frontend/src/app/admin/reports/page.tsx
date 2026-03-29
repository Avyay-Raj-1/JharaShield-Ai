"use client";

import { useState, useEffect } from "react";

const API = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

export default function AdminReportsPage() {
    const [reports, setReports] = useState<any[]>([]);
    const [filter, setFilter] = useState("active");

    const fetchReports = () => {
        fetch(`${API}/v1/reports?status=${filter}&limit=50`).then(r => r.json()).then(d => setReports(d.reports || [])).catch(console.error);
    };

    useEffect(() => { fetchReports(); }, [filter]);

    const flagReport = async (id: string) => {
        try {
            await fetch(`${API}/v1/reports/${id}/flag?flag_reason=admin_review`, { method: "PATCH" });
            fetchReports();
        } catch (e) { alert("Failed to flag"); }
    };

    return (
        <div className="p-6 space-y-4">
            <h1 className="text-2xl font-bold">Report Management</h1>

            <div className="flex gap-2">
                {["active", "historical", "flagged"].map(s => (
                    <button key={s} onClick={() => setFilter(s)} className={`px-3 py-1.5 rounded-lg text-sm capitalize ${filter === s ? "bg-blue-600 text-white" : "bg-gray-100 hover:bg-gray-200"}`}>
                        {s}
                    </button>
                ))}
            </div>

            <div className="bg-white rounded-xl shadow overflow-x-auto">
                <table className="w-full text-sm">
                    <thead className="bg-gray-50"><tr>
                        <th className="p-3 text-left">Type</th><th className="p-3 text-left">Severity</th>
                        <th className="p-3 text-left">Trust</th><th className="p-3 text-left">Description</th>
                        <th className="p-3 text-left">Location</th><th className="p-3 text-left">Actions</th>
                    </tr></thead>
                    <tbody className="divide-y">
                        {reports.map((r: any, i: number) => (
                            <tr key={i} className="hover:bg-gray-50">
                                <td className="p-3 capitalize">{r.incident_type?.replace(/_/g, " ")}</td>
                                <td className="p-3"><span className={`px-2 py-0.5 rounded text-xs ${r.severity === "severe" ? "bg-red-100 text-red-700" : "bg-yellow-100 text-yellow-700"}`}>{r.severity}</span></td>
                                <td className="p-3">{r.trust_score?.toFixed(1)}</td>
                                <td className="p-3 max-w-xs truncate">{r.description}</td>
                                <td className="p-3 text-xs">{r.latitude?.toFixed(4)}, {r.longitude?.toFixed(4)}</td>
                                <td className="p-3">
                                    {r.status === "active" && (
                                        <button onClick={() => flagReport(r.id)} className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded hover:bg-red-200">
                                            Flag
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                        {reports.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-gray-400">No {filter} reports</td></tr>}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

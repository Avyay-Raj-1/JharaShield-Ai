"use client";

import { useState, useRef, useEffect } from "react";

const API = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

interface Message {
    role: "user" | "assistant";
    content: string;
}

const quickQuestions = [
    "Is my area safe?",
    "Where is the nearest shelter?",
    "What should I do if I smell gas?",
    "What is the current AQI?",
];

export default function ChatPage() {
    const [messages, setMessages] = useState<Message[]>([
        { role: "assistant", content: "Hello! I'm JhariaShield AI assistant. Ask me about area safety, shelters, or how to report incidents." },
    ]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        scrollRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const sendMessage = async (text: string) => {
        if (!text.trim()) return;
        const userMsg: Message = { role: "user", content: text };
        setMessages(prev => [...prev, userMsg]);
        setInput("");
        setLoading(true);

        try {
            // Get user location for context
            let lat = 23.75, lon = 86.42;
            try {
                const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
                    navigator.geolocation?.getCurrentPosition(resolve, reject, { timeout: 5000 });
                });
                lat = pos.coords.latitude;
                lon = pos.coords.longitude;
            } catch { }

            // Fetch zone risk data for context
            const mapResp = await fetch(`${API}/v1/risk/map`).then(r => r.json()).catch(() => ({ zones: [] }));
            const resourcesResp = await fetch(`${API}/v1/resources?lat=${lat}&lon=${lon}&radius_km=10`).then(r => r.json()).catch(() => ({ resources: [] }));

            const zones = mapResp.zones || [];
            const resources = resourcesResp.resources || [];

            // Build contextual response (simple rule-based for now)
            let reply = generateLocalResponse(text, zones, resources, lat, lon);

            setMessages(prev => [...prev, { role: "assistant", content: reply }]);
        } catch {
            setMessages(prev => [...prev, { role: "assistant", content: "Sorry, I'm having trouble connecting. Please try again." }]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col h-[calc(100vh-64px)]">
            {/* Quick questions */}
            <div className="p-3 bg-white border-b flex gap-2 overflow-x-auto">
                {quickQuestions.map((q, i) => (
                    <button key={i} onClick={() => sendMessage(q)}
                        className="flex-shrink-0 px-3 py-1.5 bg-blue-50 text-blue-700 text-xs rounded-full hover:bg-blue-100 border border-blue-200">
                        {q}
                    </button>
                ))}
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
                {messages.map((msg, i) => (
                    <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${msg.role === "user"
                                ? "bg-blue-600 text-white rounded-br-sm"
                                : "bg-white text-gray-800 shadow rounded-bl-sm border"
                            }`}>
                            {msg.content}
                        </div>
                    </div>
                ))}
                {loading && (
                    <div className="flex justify-start">
                        <div className="bg-white p-3 rounded-2xl shadow border text-sm text-gray-400">Thinking...</div>
                    </div>
                )}
                <div ref={scrollRef} />
            </div>

            {/* Input */}
            <div className="p-3 bg-white border-t flex gap-2">
                <input
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && sendMessage(input)}
                    className="flex-1 rounded-full border px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Ask about safety, shelters, reports..."
                />
                <button onClick={() => sendMessage(input)}
                    className="bg-blue-600 text-white px-4 py-2 rounded-full hover:bg-blue-700 text-sm font-medium">
                    Send
                </button>
            </div>
        </div>
    );
}

function generateLocalResponse(query: string, zones: any[], resources: any[], lat: number, lon: number): string {
    const q = query.toLowerCase();

    // Find nearest zone
    let nearestZone = zones[0];
    if (zones.length > 0) {
        let minDist = Infinity;
        for (const z of zones) {
            const d = Math.sqrt(Math.pow(z.center_lat - lat, 2) + Math.pow(z.center_lon - lon, 2));
            if (d < minDist) { minDist = d; nearestZone = z; }
        }
    }

    const dangerZones = zones.filter(z => z.classification === "DANGER");
    const warnZones = zones.filter(z => z.classification === "WARNING");

    if (q.includes("safe") || q.includes("area")) {
        if (!nearestZone) return "I don't have zone data yet. Please try again later.";
        const statusLabel = nearestZone.classification === "DANGER" ? "[CRITICAL]" : nearestZone.classification === "WARNING" ? "[WARNING]" : "[SAFE]";
        let msg = `${statusLabel} Your nearest zone **${nearestZone.zone_name}** is at **${nearestZone.classification}** level (score: ${nearestZone.risk_score}/100).`;
        if (nearestZone.classification === "DANGER") {
            msg += "\n\n[URGENT] I strongly recommend evacuating to the nearest shelter immediately.";
            if (resources.length > 0) {
                msg += `\n\n[SHELTER] Nearest shelter: **${resources[0].name}** (${resources[0].distance_km} km away)`;
            }
        }
        return msg;
    }

    if (q.includes("shelter") || q.includes("hospital")) {
        const shelters = resources.filter((r: any) => r.type === "shelter" || r.type === "hospital");
        if (shelters.length === 0) return "No shelters found nearby. Please check with local authorities.";
        let msg = "Nearest emergency facilities:\n";
        for (const s of shelters.slice(0, 3)) {
            msg += `\n• **${s.name}** (${s.type}) — ${s.distance_km} km\n  ${s.address}`;
        }
        return msg;
    }

    if (q.includes("gas") || q.includes("smell")) {
        return "If you smell gas:\n\n1. [ACTION] Leave the area immediately\n2. [ACTION] Move upwind to fresh air\n3. [CALL] Call emergency services\n4. [REPORT] Report it using the Report tab\n5. [WARNING] Do NOT use any electrical switches\n\nWould you like me to help you file a report?";
    }

    if (q.includes("aqi") || q.includes("air")) {
        return `Current conditions are being monitored. ${dangerZones.length} zones are at DANGER level and ${warnZones.length} at WARNING. Check the map for real-time AQI overlays.`;
    }

    if (q.includes("report")) {
        return "To report an incident:\n\n1. Go to the **Report** tab\n2. Select the incident type (fire, gas, subsidence, etc.)\n3. Choose severity level\n4. Describe what you observe\n5. Your location is auto-detected\n\nReports are verified by our AI and contribute to risk scoring.";
    }

    return `Based on current data: ${dangerZones.length} zones are at DANGER, ${warnZones.length} at WARNING, and ${zones.length - dangerZones.length - warnZones.length} at SAFE. Ask me about your area's safety, nearest shelters, or how to report incidents!`;
}

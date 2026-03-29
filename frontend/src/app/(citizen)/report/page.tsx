"use client";

import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Flame, Wind, Mountain, AlertTriangle, ClipboardList, CheckCircle2, MapPin, Send } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

const reportSchema = z.object({
    incident_type: z.enum(["fire_visible", "gas_smell", "ground_cracking", "breathing_difficulty", "subsidence", "other"]),
    description: z.string().min(10, "Minimum 10 characters").max(500, "Maximum 500 characters"),
    severity: z.enum(["mild", "moderate", "severe"]),
});

type ReportFormValues = z.infer<typeof reportSchema>;

const typeIcons: Record<string, React.ReactNode> = {
    fire_visible: <Flame className="w-8 h-8 text-orange-500" />,
    gas_smell: <Wind className="w-8 h-8 text-blue-500" />,
    ground_cracking: <Mountain className="w-8 h-8 text-amber-700" />,
    breathing_difficulty: <Wind className="w-8 h-8 text-purple-500" />,
    subsidence: <AlertTriangle className="w-8 h-8 text-red-500" />,
    other: <ClipboardList className="w-8 h-8 text-gray-500" />,
};

export default function ReportIncidentPage() {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState("");

    const { register, handleSubmit, formState: { errors }, reset } = useForm<ReportFormValues>({
        resolver: zodResolver(reportSchema),
    });

    const onSubmit = async (data: ReportFormValues) => {
        setIsSubmitting(true);
        setError("");

        try {
            const position = await new Promise<GeolocationPosition>((resolve, reject) => {
                if (!navigator.geolocation) return reject(new Error("Geolocation not supported"));
                navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000 });
            });

            const payload = {
                ...data,
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
            };

            const resp = await fetch(`${API}/v1/reports/`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            if (!resp.ok) {
                const err = await resp.json();
                throw new Error(err.detail || "Failed to submit report");
            }

            setSuccess(true);
            reset();
        } catch (e: any) {
            setError(e.message || "Something went wrong.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="max-w-xl mx-auto p-4 md:p-8">
            <h2 className="text-2xl font-bold mb-2">Report an Incident</h2>
            <p className="text-gray-500 text-sm mb-6">Your location is auto-attached. Reports help improve risk scoring.</p>

            {success ? (
                <div className="bg-green-50 border-l-4 border-green-500 text-green-800 p-5 rounded-lg">
                    <p className="font-bold text-lg flex items-center gap-2"><CheckCircle2 className="w-6 h-6 text-green-600" /> Report Submitted!</p>
                    <p className="mt-1">Thank you. Authorities will be alerted if risk is confirmed.</p>
                    <button onClick={() => setSuccess(false)} className="mt-4 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 text-sm">
                        Submit Another
                    </button>
                </div>
            ) : (
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 bg-white p-6 rounded-xl shadow-lg border">
                    {error && <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-3 rounded text-sm">{error}</div>}

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Incident Type</label>
                        <div className="grid grid-cols-3 gap-2">
                            {Object.entries(typeIcons).map(([key, icon]) => (
                                <label key={key} className="flex flex-col items-center p-3 border rounded-lg cursor-pointer hover:bg-gray-50 has-[:checked]:bg-blue-50 has-[:checked]:border-blue-500">
                                    <input type="radio" value={key} {...register("incident_type")} className="sr-only" />
                                    <span className="mb-2">{icon}</span>
                                    <span className="text-xs text-center capitalize">{key.replace(/_/g, " ")}</span>
                                </label>
                            ))}
                        </div>
                        {errors.incident_type && <p className="text-red-500 text-xs mt-1">{errors.incident_type.message}</p>}
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Severity</label>
                        <select {...register("severity")} className="w-full rounded-lg border-gray-300 border p-2.5 focus:border-blue-500 focus:ring-blue-500">
                            <option value="mild">Mild — No immediate danger</option>
                            <option value="moderate">Moderate — Monitor closely</option>
                            <option value="severe">Severe — Immediate threat</option>
                        </select>
                        {errors.severity && <p className="text-red-500 text-xs mt-1">{errors.severity.message}</p>}
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Description</label>
                        <textarea
                            {...register("description")}
                            rows={3}
                            className="w-full rounded-lg border-gray-300 border p-2.5 focus:border-blue-500 focus:ring-blue-500"
                            placeholder="Describe what you see, hear, or smell..."
                        />
                        {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description.message}</p>}
                    </div>

                    <div className="bg-blue-50 p-3 rounded-lg text-xs text-blue-800 flex items-center gap-2">
                        <MapPin className="w-4 h-4"/> Your GPS location will be automatically attached on submit.
                    </div>

                    <button type="submit" disabled={isSubmitting}
                        className="w-full py-3 px-4 rounded-lg font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 shadow-md">
                        {isSubmitting ? "Submitting..." : <div className="flex items-center justify-center gap-2"><Send className="w-5 h-5"/> Submit Report</div>}
                    </button>
                </form>
            )}
        </div>
    );
}

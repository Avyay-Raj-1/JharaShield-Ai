"use client";

import dynamic from 'next/dynamic';

// Leaflet won't work with SSR, so we dynamically import it
const RiskMap = dynamic(
    () => import('@/components/Map/RiskMap'),
    { ssr: false }
)

export default function MapPage() {
    return (
        <div className="flex flex-col h-full">
            <div className="p-4 bg-white shadow-sm z-10">
                <h2 className="text-xl font-bold">Live Risk Map</h2>
                <p className="text-sm text-gray-500">Real-time AI analysis of fire hazards & air quality</p>
            </div>
            <div className="flex-1 relative z-0">
                <RiskMap />
            </div>
        </div>
    )
}

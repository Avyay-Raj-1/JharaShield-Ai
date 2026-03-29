"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { ClipboardList, Hospital, MapPin, Shield } from "lucide-react";

const navItems = [
    { href: "/volunteer/incidents", label: "Incidents", icon: <ClipboardList className="w-5 h-5"/> },
    { href: "/volunteer/resources", label: "Resources", icon: <Hospital className="w-5 h-5 text-emerald-500"/> },
    { href: "/map", label: "Map", icon: <MapPin className="w-5 h-5"/> },
];

export default function VolunteerLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();

    return (
        <div className="min-h-screen bg-gray-50">
            <header className="bg-white shadow-sm border-b px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Shield className="w-6 h-6 text-blue-500" />
                    <h1 className="font-bold text-gray-900">JhariaShield</h1>
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Volunteer</span>
                </div>
            </header>
            <main className="pb-16">{children}</main>
            <nav className="fixed bottom-0 left-0 right-0 bg-white border-t flex z-50">
                {navItems.map(item => (
                    <Link key={item.href} href={item.href}
                        className={`flex-1 flex flex-col items-center py-2 text-xs ${pathname?.startsWith(item.href) ? "text-blue-600" : "text-gray-500"}`}>
                        <span className="mb-1">{item.icon}</span>
                        {item.label}
                    </Link>
                ))}
            </nav>
        </div>
    );
}

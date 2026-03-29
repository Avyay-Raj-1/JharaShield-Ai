"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { MapPin, AlertTriangle, MessageSquare, Shield } from "lucide-react";

const navItems = [
    { href: "/map", label: "Map", icon: <MapPin className="w-5 h-5" /> },
    { href: "/report", label: "Report", icon: <AlertTriangle className="w-5 h-5 text-red-500" /> },
    { href: "/chat", label: "Chat", icon: <MessageSquare className="w-5 h-5" /> },
];

export default function CitizenLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();

    return (
        <div className="min-h-screen bg-gray-50">
            <header className="bg-gradient-to-r from-slate-900 to-slate-800 text-white px-4 py-3 flex items-center justify-between shadow-lg">
                <div className="flex items-center gap-2">
                    <Shield className="w-6 h-6 text-blue-400" />
                    <h1 className="font-bold flex items-center gap-2">JhariaShield AI</h1>
                </div>
                <Link href="/" className="text-xs text-slate-300 hover:text-white">Home</Link>
            </header>
            <main className="pb-16">{children}</main>
            <nav className="fixed bottom-0 left-0 right-0 bg-white border-t flex z-50 shadow-lg">
                {navItems.map(item => (
                    <Link key={item.href} href={item.href}
                        className={`flex-1 flex flex-col items-center py-2.5 text-xs font-medium transition ${pathname === item.href ? "text-blue-600" : "text-gray-400 hover:text-gray-600"
                            }`}>
                        <span className="mb-0.5">{item.icon}</span>
                        {item.label}
                    </Link>
                ))}
            </nav>
        </div>
    );
}

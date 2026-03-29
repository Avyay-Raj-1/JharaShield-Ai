"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { BarChart3, AlertCircle, ClipboardList, Shield, ArrowLeft } from "lucide-react";

const navItems = [
    { href: "/admin/dashboard", label: "Dashboard", icon: <BarChart3 className="w-5 h-5" /> },
    { href: "/admin/alerts", label: "Alerts", icon: <AlertCircle className="w-5 h-5" /> },
    { href: "/admin/reports", label: "Reports", icon: <ClipboardList className="w-5 h-5" /> },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();

    return (
        <div className="flex min-h-screen bg-gray-100">
            {/* Sidebar */}
            <aside className="w-64 bg-slate-900 text-white hidden md:flex flex-col">
                <div className="p-5 border-b border-slate-700">
                    <h1 className="text-lg font-bold flex items-center gap-2"><Shield className="w-5 h-5 text-blue-500"/> JhariaShield</h1>
                    <p className="text-xs text-slate-400 mt-1">Admin Command Center</p>
                </div>
                <nav className="flex-1 p-3 space-y-1">
                    {navItems.map(item => (
                        <Link key={item.href} href={item.href}
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition ${pathname === item.href ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-slate-800"
                                }`}>
                            <span>{item.icon}</span>
                            {item.label}
                        </Link>
                    ))}
                </nav>
                <div className="p-4 border-t border-slate-700">
                    <Link href="/map" className="text-xs text-slate-400 hover:text-white flex items-center gap-1"><ArrowLeft className="w-3 h-3"/> Back to Map</Link>
                </div>
            </aside>

            {/* Mobile nav */}
            <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t z-50 flex">
                {navItems.map(item => (
                    <Link key={item.href} href={item.href}
                        className={`flex-1 flex flex-col items-center py-2 text-xs ${pathname === item.href ? "text-blue-600" : "text-gray-500"}`}>
                        <span className="text-xl">{item.icon}</span>
                        {item.label}
                    </Link>
                ))}
            </div>

            {/* Content */}
            <main className="flex-1 overflow-y-auto pb-16 md:pb-0">{children}</main>
        </div>
    );
}

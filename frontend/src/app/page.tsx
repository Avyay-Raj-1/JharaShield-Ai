import Link from "next/link";
import { Shield, AlertTriangle, Wind, MapPin, Activity, Flame, Users, User, ArrowRight, Info } from "lucide-react";

export default function HomePage() {
    return (
        <div className="min-h-screen bg-slate-950 text-white font-sans selection:bg-blue-500/30">
            {/* Nav */}
            <nav className="fixed top-0 inset-x-0 z-50 flex items-center justify-between px-8 py-5 bg-slate-950/80 backdrop-blur-md border-b border-white/5">
                <div className="flex items-center gap-3">
                    <Shield className="w-8 h-8 text-blue-500" />
                    <span className="text-2xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">JhariaShield</span>
                </div>
                <div className="flex gap-4">
                    <Link href="/map" className="text-sm font-medium text-slate-300 hover:text-white transition">Live Map</Link>
                    <Link href="/report" className="text-sm font-medium text-slate-300 hover:text-white transition">Report</Link>
                </div>
            </nav>

            {/* Hero */}
            <header className="relative min-h-[90vh] flex items-center justify-center overflow-hidden pt-20">
                <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg%20width%3D%2260%22%20height%3D%2260%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M0%200h60v60H0z%22%20fill%3D%22none%22%2F%3E%3Cpath%20d%3D%22M30%200v60M0%2030h60%22%20stroke%3D%22%23ffffff04%22%20stroke-width%3D%221%22%2F%3E%3C%2Fsvg%3E')] opacity-40" />
                <div className="absolute inset-0 bg-gradient-to-b from-blue-950/20 via-slate-950/50 to-slate-950 pointer-events-none" />
                <div className="relative z-10 max-w-5xl mx-auto text-center px-6">
                    <div className="inline-flex items-center gap-3 bg-red-500/10 text-red-500 text-xs font-semibold px-4 py-1.5 rounded-full mb-8 border border-red-500/20 shadow-[0_0_15px_rgba(239,68,68,0.2)]">
                        <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                        LIVE MONITORING ACTIVE
                    </div>
                    <h1 className="text-6xl md:text-8xl font-black tracking-tighter leading-[1.1] mb-8">
                        Intelligence for <br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-500 via-cyan-400 to-emerald-400 drop-shadow-sm">
                            Ground Truth.
                        </span>
                    </h1>
                    <p className="text-xl md:text-2xl text-slate-400 max-w-3xl mx-auto mb-12 font-light leading-relaxed">
                        A state-of-the-art disaster intelligence platform engineered to protect Jharia's communities utilizing NASA FIRMS satellite data and real-time environmental sensors.
                    </p>

                    <div className="flex flex-col sm:flex-row gap-5 justify-center">
                        <Link href="/map" className="group flex items-center justify-center gap-2 px-8 py-4 bg-white text-slate-950 rounded-xl font-bold hover:bg-slate-200 transition-all duration-300">
                            <MapPin className="w-5 h-5" /> Open Live Map
                        </Link>
                        <Link href="/report" className="group flex items-center justify-center gap-2 px-8 py-4 bg-slate-900 border border-slate-700 rounded-xl font-bold hover:bg-slate-800 transition-all duration-300">
                            <AlertTriangle className="w-5 h-5 text-orange-400" /> Report Incident
                        </Link>
                    </div>
                </div>
            </header>

            {/* Scroll Story 1: Human Impact & AQI */}
            <section className="relative min-h-screen flex items-center py-20 bg-fixed bg-cover bg-center" style={{ backgroundImage: "url('/bg-images/Boys%20walking%20in%20dust.png')" }}>
                <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-[2px]" />
                <div className="relative z-10 max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                    <div>
                        <div className="inline-flex items-center gap-2 text-cyan-400 font-semibold mb-4 tracking-wider text-sm uppercase">
                            <Wind className="w-4 h-4" /> The Human Impact
                        </div>
                        <h2 className="text-4xl md:text-5xl font-bold mb-6 leading-tight">Breathing Through the Dust</h2>
                        <p className="text-lg text-slate-300 mb-6 leading-relaxed">
                            For generations, the residents of Jharia have lived amidst one of the world's most severe continuous ecological disasters. Open-cast mining and century-old underground fires release massive amounts of particulate matter and toxic gases directly into the living spaces of over 500,000 residents.
                        </p>
                        <p className="text-lg text-slate-300 leading-relaxed border-l-4 border-cyan-500 pl-4 py-2 bg-gradient-to-r from-cyan-500/10 to-transparent">
                            JhariaShield provides real-time atmospheric intelligence to help citizens avoid the most dangerous zones and protect their respiratory health.
                        </p>
                    </div>
                    
                    {/* AQI Ranking Component */}
                    <div className="bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl">
                        <h3 className="text-2xl font-bold mb-6 flex items-center gap-3">
                            <Activity className="w-6 h-6 text-cyan-400" /> Current AQI Rankings
                        </h3>
                        <div className="space-y-4">
                            {[
                                { loc: 'Lodna Colliery', aqi: 485, status: 'HAZARDOUS', color: 'text-red-500', bg: 'bg-red-500' },
                                { loc: 'Kusunda Area', aqi: 412, status: 'HAZARDOUS', color: 'text-red-500', bg: 'bg-red-500' },
                                { loc: 'BCCL Township', aqi: 310, status: 'SEVERE', color: 'text-purple-400', bg: 'bg-purple-500' },
                                { loc: 'Dhanbad Station', aqi: 245, status: 'POOR', color: 'text-orange-400', bg: 'bg-orange-500' },
                                { loc: 'Saraidhela', aqi: 180, status: 'MODERATE', color: 'text-yellow-400', bg: 'bg-yellow-500' }
                            ].map((item, i) => (
                                <div key={i} className="flex items-center justify-between p-4 rounded-xl bg-white/5 hover:bg-white/10 transition">
                                    <div className="font-medium text-slate-200">{item.loc}</div>
                                    <div className="flex items-center gap-4">
                                        <div className="text-right">
                                            <div className={`font-bold text-xl ${item.color}`}>{item.aqi}</div>
                                            <div className="text-[10px] tracking-widest text-slate-400 uppercase">{item.status}</div>
                                        </div>
                                        <div className={`h-8 w-1 rounded-full ${item.bg}`} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* Scroll Story 2: Core Issue & Mines */}
            <section className="relative min-h-screen flex items-center py-20 bg-fixed bg-cover bg-center" style={{ backgroundImage: "url('/bg-images/CCL%20mining.png')" }}>
                <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm" />
                <div className="relative z-10 max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                    <div className="order-2 lg:order-1">
                        <div className="bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl">
                            <h3 className="text-2xl font-bold mb-6 flex items-center gap-3">
                                <Info className="w-6 h-6 text-amber-500" /> Active Mining Operations
                            </h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {[
                                    { name: 'Kusunda OCP', type: 'Open Cast', operator: 'BCCL' },
                                    { name: 'Bhowrah Colliery', type: 'Underground', operator: 'BCCL' },
                                    { name: 'Lodna Area', type: 'Mixed', operator: 'BCCL' },
                                    { name: 'Bastacola', type: 'Open Cast', operator: 'BCCL' },
                                    { name: 'Katras Area', type: 'Underground', operator: 'BCCL' },
                                    { name: 'Pootkee Balihari', type: 'Project', operator: 'BCCL' }
                                ].map((mine, i) => (
                                    <div key={i} className="group p-4 rounded-xl bg-white/5 border border-white/5 hover:border-amber-500/30 transition-all cursor-crosshair">
                                        <div className="font-semibold text-white mb-1">{mine.name}</div>
                                        <div className="flex justify-between text-xs text-slate-400">
                                            <span>Type: <span className="text-slate-300">{mine.type}</span></span>
                                            <span>Op: <span className="text-amber-400">{mine.operator}</span></span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                    <div className="order-1 lg:order-2">
                        <div className="inline-flex items-center gap-2 text-amber-500 font-semibold mb-4 tracking-wider text-sm uppercase">
                            <AlertTriangle className="w-4 h-4" /> The Core Operation
                        </div>
                        <h2 className="text-4xl md:text-5xl font-bold mb-6 leading-tight">Sprawling Coalfields</h2>
                        <p className="text-lg text-slate-300 mb-6 leading-relaxed">
                            Dhanbad is the coal capital of India. The Jharia coalfield spans over 260 square kilometers, hosting dozens of massive active mining units. The transition to predominantly open-cast mining over the past decades has immensely increased production rates but exponentially multiplied the environmental degradation footprint.
                        </p>
                        <p className="text-lg text-slate-300 leading-relaxed border-l-4 border-amber-500 pl-4 py-2 bg-gradient-to-r from-amber-500/10 to-transparent">
                            Understanding the exact active perimeters of these sprawling networks allows our AI models to more accurately predict localized subsidence and blast-dust vectors.
                        </p>
                    </div>
                </div>
            </section>

            {/* Scroll Story 3: Unseen Danger */}
            <section className="relative min-h-[90vh] flex items-center py-20 bg-fixed bg-cover bg-center" style={{ backgroundImage: "url('/bg-images/Jharia%20fire%20pics.png')" }}>
                <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-[2px]" />
                <div className="relative z-10 max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                    <div>
                        <div className="inline-flex items-center gap-2 text-red-500 font-semibold mb-4 tracking-wider text-sm uppercase">
                            <Flame className="w-4 h-4 text-red-500" /> The Unseen Danger
                        </div>
                        <h2 className="text-4xl md:text-5xl font-bold mb-6 leading-tight">A Century of Underground Fires</h2>
                        <p className="text-lg text-slate-300 mb-6 leading-relaxed">
                            Since 1916, underground fires have raged in the coal seams beneath Jharia. These infernos consume massive reserves and hollow out the earth, leading to sudden, catastrophic surface subsidence that swallows homes without warning.
                        </p>
                        <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-6 mt-8">
                            <h4 className="text-red-400 font-bold mb-3 flex items-center gap-2"><Wind className="w-5 h-5"/> Hazardous Gas Evolution</h4>
                            <p className="text-red-200/80 text-sm leading-relaxed mb-4">The continuous combustion occurring in low-oxygen underground environments releases lethal concentrations of highly toxic gases through surface fissures.</p>
                            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <li className="bg-slate-950/50 p-3 rounded-lg border border-red-500/10 hover:border-red-500/30 transition">
                                    <strong className="text-white block">Carbon Monoxide (CO)</strong>
                                    <span className="text-xs text-slate-400">Odorless, extremely lethal in low concentrations.</span>
                                </li>
                                <li className="bg-slate-950/50 p-3 rounded-lg border border-red-500/10 hover:border-red-500/30 transition">
                                    <strong className="text-white block">Sulfur Dioxide (SO2)</strong>
                                    <span className="text-xs text-slate-400">Causes severe acid rain and respiratory agony.</span>
                                </li>
                                <li className="bg-slate-950/50 p-3 rounded-lg border border-red-500/10 hover:border-red-500/30 transition">
                                    <strong className="text-white block">Methane (CH4)</strong>
                                    <span className="text-xs text-slate-400">Highly explosive, accelerating fire spread.</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>

            {/* Role Portals */}
            <section className="bg-slate-950 py-32 px-6 relative z-10 border-t border-white/5">
                <div className="max-w-5xl mx-auto">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl md:text-4xl font-bold mb-4">Choose Your Access Portal</h2>
                        <p className="text-slate-400">Secure entry points for different operational roles.</p>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <Link href="/map" className="group relative bg-slate-900/50 border border-slate-800 p-8 rounded-3xl hover:bg-slate-800 transition duration-300 overflow-hidden">
                            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-cyan-400 transform scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
                            <User className="w-10 h-10 text-cyan-400 mb-6" />
                            <h3 className="text-xl font-bold mb-2">Citizen</h3>
                            <p className="text-sm text-slate-400 mb-6 leading-relaxed">Access real-time public danger maps, report incidents, and check local air quality.</p>
                            <div className="flex items-center text-cyan-400 text-sm font-semibold group-hover:gap-3 transition-all gap-2">Enter Portal <ArrowRight className="w-4 h-4"/></div>
                        </Link>
                        
                        <Link href="/volunteer/incidents" className="group relative bg-slate-900/50 border border-slate-800 p-8 rounded-3xl hover:bg-slate-800 transition duration-300 overflow-hidden">
                            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 to-green-400 transform scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
                            <Users className="w-10 h-10 text-emerald-400 mb-6" />
                            <h3 className="text-xl font-bold mb-2">Volunteer</h3>
                            <p className="text-sm text-slate-400 mb-6 leading-relaxed">Manage verified incident reports, coordinate evacuations, and update community boards.</p>
                            <div className="flex items-center text-emerald-400 text-sm font-semibold group-hover:gap-3 transition-all gap-2">Enter Portal <ArrowRight className="w-4 h-4"/></div>
                        </Link>
                        
                        <Link href="/admin/dashboard" className="group relative bg-slate-900/50 border border-slate-800 p-8 rounded-3xl hover:bg-slate-800 transition duration-300 overflow-hidden">
                            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-500 to-indigo-400 transform scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
                            <Shield className="w-10 h-10 text-purple-400 mb-6" />
                            <h3 className="text-xl font-bold mb-2">Command Center</h3>
                            <p className="text-sm text-slate-400 mb-6 leading-relaxed">Full system analytics, system health monitoring, and administrative override controls.</p>
                            <div className="flex items-center text-purple-400 text-sm font-semibold group-hover:gap-3 transition-all gap-2">Enter Portal <ArrowRight className="w-4 h-4"/></div>
                        </Link>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="bg-slate-950 px-6 py-12 text-center text-slate-500">
                <div className="flex items-center justify-center gap-2 mb-4">
                    <Shield className="w-5 h-5 text-slate-600" />
                    <span className="font-bold tracking-tight text-slate-400">JhariaShield</span>
                </div>
                <p className="text-sm">Protecting Jharia's Communities with Satellite Intelligence & Advanced Threat Modeling</p>
                <p className="text-xs mt-4 text-slate-600">Data Sources: NASA FIRMS • Open-Meteo • ISRO • Community Sensor Network</p>
            </footer>
        </div>
    );
}

export default function PublicHome() {
    return (
        <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex flex-col items-center justify-center p-4">
            <div className="max-w-2xl text-center space-y-8">
                <h1 className="text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-green-600 to-blue-600">
                    JhariaShield AI
                </h1>
                <p className="text-xl text-gray-700">
                    Real-time geospatial risk alerts and citizen portal for the Jharia coalfield region.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-8">
                    <a href="/map" className="block p-6 bg-white rounded-xl shadow-md hover:shadow-lg transition">
                        <h2 className="text-xl font-bold text-gray-900 mb-2">Citizen Portal</h2>
                        <p className="text-gray-600">View real-time risk maps and report incidents.</p>
                    </a>

                    <a href="/task-queue" className="block p-6 bg-white rounded-xl shadow-md hover:shadow-lg transition">
                        <h2 className="text-xl font-bold text-gray-900 mb-2">Volunteer Portal</h2>
                        <p className="text-gray-600">Help verify reports and distribute resources.</p>
                    </a>

                    <a href="/dashboard" className="block p-6 bg-white rounded-xl shadow-md hover:shadow-lg transition border-2 border-indigo-100">
                        <h2 className="text-xl font-bold text-indigo-900 mb-2">Command Center</h2>
                        <p className="text-gray-600">Admin dashboard for regional authorities.</p>
                    </a>
                </div>
            </div>
        </div>
    )
}

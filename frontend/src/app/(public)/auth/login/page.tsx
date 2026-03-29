import { Button } from "@/components/ui/button";

export default function LoginPage() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
            <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-sm border border-slate-200 space-y-6">
                <div className="text-center space-y-2">
                    <h1 className="text-2xl font-bold text-slate-900">Sign In</h1>
                    <p className="text-sm text-slate-500">Enter your credentials to access your console</p>
                </div>

                <form className="space-y-4">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700">Email</label>
                        <input type="email" className="w-full border border-slate-300 rounded-md p-2" placeholder="admin@jhariashield.in" />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700">Password</label>
                        <input type="password" className="w-full border border-slate-300 rounded-md p-2" placeholder="••••••••" />
                    </div>

                    <Button className="w-full" type="button">Sign In</Button>
                </form>

                <div className="text-center text-sm">
                    <a href="/" className="text-slate-500 hover:text-slate-900">← Back to Home</a>
                </div>
            </div>
        </div>
    );
}

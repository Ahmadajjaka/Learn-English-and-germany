import { Link, useLocation } from "wouter";
import { Mic, LayoutDashboard, LogOut } from "lucide-react";
import { useTelegramAuth } from "@/hooks/use-dashboard";

export function Navbar() {
  const { isAuthenticated, logout } = useTelegramAuth();
  const [location] = useLocation();

  return (
    <nav className="border-b border-border/40 bg-white/80 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link href="/" className="flex items-center gap-2 group cursor-pointer">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white group-hover:scale-105 transition-transform">
              <Mic className="w-5 h-5" />
            </div>
            <span className="font-display font-bold text-xl text-slate-900">
              Lingua<span className="text-primary">Bot</span>
            </span>
          </Link>

          <div className="flex items-center gap-4">
            {isAuthenticated ? (
              <>
                <Link href="/dashboard">
                  <span className={`text-sm font-medium px-4 py-2 rounded-lg transition-colors cursor-pointer ${location === '/dashboard' ? 'bg-primary/10 text-primary' : 'text-slate-600 hover:text-slate-900'}`}>
                    Dashboard
                  </span>
                </Link>
                <button
                  onClick={logout}
                  className="flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-destructive transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </>
            ) : (
              <Link href="/dashboard">
                <button className="bg-slate-900 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-slate-800 transition-colors shadow-lg shadow-slate-900/10">
                  Get Started
                </button>
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

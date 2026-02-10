import { Navbar } from "@/components/Navbar";
import { TelegramLogin } from "@/components/TelegramLogin";
import { StatsOverview } from "@/components/StatsOverview";
import { ProgressChart } from "@/components/ProgressChart";
import { SessionList } from "@/components/SessionList";
import { useTelegramAuth, useUserStats, useSessions, useVocabularies } from "@/hooks/use-dashboard";
import { Book, Loader2 } from "lucide-react";
import { motion } from "framer-motion";

export default function Dashboard() {
  const { isAuthenticated, telegramId } = useTelegramAuth();
  const { data: stats, isLoading: statsLoading } = useUserStats(telegramId);
  const { data: sessions, isLoading: sessionsLoading } = useSessions(telegramId);
  const { data: vocabularies } = useVocabularies(telegramId);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="flex items-center justify-center min-h-[calc(100vh-64px)] px-4">
          <TelegramLogin />
        </div>
      </div>
    );
  }

  if (statsLoading || sessionsLoading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="flex items-center justify-center min-h-[calc(100vh-64px)]">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-slate-500 font-medium">Loading your progress...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <Navbar />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <header className="mb-8">
          <h1 className="text-3xl font-display font-bold text-slate-900">Welcome back!</h1>
          <p className="text-slate-500 mt-1">Here's how your language journey is going.</p>
        </header>

        {stats && <StatsOverview stats={stats} />}

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <ProgressChart />
            {sessions && <SessionList sessions={sessions} />}
          </div>

          <div className="space-y-8">
            <div className="bg-white rounded-2xl border border-border/50 shadow-sm p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-emerald-100 rounded-lg text-emerald-600">
                  <Book className="w-5 h-5" />
                </div>
                <h3 className="font-bold font-display text-lg">Recent Vocabulary</h3>
              </div>
              
              {vocabularies && vocabularies.length > 0 ? (
                <div className="space-y-4">
                  {vocabularies.slice(0, 5).map((vocab, i) => (
                    <motion.div 
                      key={vocab.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-100"
                    >
                      <div className="flex justify-between items-start">
                        <span className="font-semibold text-slate-900">{vocab.word}</span>
                        {vocab.mastered && (
                          <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                            Mastered
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-500 mt-1">{vocab.translation}</p>
                    </motion.div>
                  ))}
                  <button className="w-full py-2 text-sm text-center text-primary font-medium hover:underline mt-2">
                    View All Vocabulary
                  </button>
                </div>
              ) : (
                <div className="text-center py-8 text-slate-500 text-sm">
                  No vocabulary words learned yet.
                </div>
              )}
            </div>

            <div className="bg-gradient-to-br from-primary to-blue-600 rounded-2xl p-6 text-white shadow-lg shadow-blue-500/20">
              <h3 className="font-bold font-display text-xl mb-2">Practice Tip</h3>
              <p className="text-blue-100 text-sm leading-relaxed mb-4">
                Consistent practice is key! Try to have at least one short conversation with the bot every day to maintain your streak.
              </p>
              <button className="w-full py-2.5 bg-white/10 hover:bg-white/20 rounded-lg text-sm font-semibold transition-colors backdrop-blur-sm border border-white/20">
                Start New Session
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

import { Session } from "@shared/schema";
import { Link } from "wouter";
import { format } from "date-fns";
import { PlayCircle, ArrowRight } from "lucide-react";

interface SessionListProps {
  sessions: Session[];
}

export function SessionList({ sessions }: SessionListProps) {
  if (sessions.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-border/50 text-center">
        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <PlayCircle className="w-8 h-8 text-slate-400" />
        </div>
        <h3 className="text-lg font-bold mb-2">No sessions yet</h3>
        <p className="text-muted-foreground">Start chatting with the bot on Telegram to see your history here.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-border/50 shadow-sm overflow-hidden">
      <div className="p-6 border-b border-border/50 flex justify-between items-center">
        <h3 className="text-lg font-bold font-display">Recent Sessions</h3>
      </div>
      <div className="divide-y divide-border/50">
        {sessions.map((session) => (
          <div key={session.id} className="p-6 hover:bg-slate-50 transition-colors group">
            <div className="flex items-center justify-between">
              <div className="flex gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                  session.mode === 'free' ? 'bg-blue-100 text-blue-600' :
                  session.mode === 'scenario' ? 'bg-purple-100 text-purple-600' :
                  'bg-orange-100 text-orange-600'
                }`}>
                  <PlayCircle className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900 capitalize">{session.mode} Practice</h4>
                  <p className="text-sm text-slate-500 mt-1">
                    {session.topic || "General Conversation"} • {session.startTime ? format(new Date(session.startTime), 'PPP') : 'Unknown Date'}
                  </p>
                </div>
              </div>
              <Link href={`/session/${session.id}`}>
                <button className="flex items-center gap-2 text-sm font-medium text-slate-600 group-hover:text-primary transition-colors">
                  View Details
                  <ArrowRight className="w-4 h-4" />
                </button>
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

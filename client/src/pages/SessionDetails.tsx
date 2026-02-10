import { useRoute, Link } from "wouter";
import { Navbar } from "@/components/Navbar";
import { useSession } from "@/hooks/use-dashboard";
import { Loader2, ArrowLeft, User, Bot, Play, CheckCircle } from "lucide-react";
import { format } from "date-fns";

export default function SessionDetails() {
  const [, params] = useRoute("/session/:id");
  const id = parseInt(params?.id || "0");
  const { data: session, isLoading, error } = useSession(id);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center">
        <p className="text-slate-500 mb-4">Session not found.</p>
        <Link href="/dashboard" className="text-primary hover:underline">Return to Dashboard</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link href="/dashboard" className="inline-flex items-center text-sm text-slate-500 hover:text-slate-900 mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back to Dashboard
        </Link>

        <header className="bg-white p-8 rounded-2xl border border-border/50 shadow-sm mb-8">
          <div className="flex justify-between items-start">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${
                  session.mode === 'free' ? 'bg-blue-100 text-blue-700' :
                  session.mode === 'scenario' ? 'bg-purple-100 text-purple-700' :
                  'bg-orange-100 text-orange-700'
                }`}>
                  {session.mode}
                </span>
                <span className="text-slate-400 text-sm">
                  {session.startTime && format(new Date(session.startTime), "PPP 'at' p")}
                </span>
              </div>
              <h1 className="text-2xl font-display font-bold text-slate-900 mb-2">
                {session.topic || "Conversation Practice"}
              </h1>
              {session.feedback && (
                <div className="mt-4 p-4 bg-emerald-50 border border-emerald-100 rounded-xl text-emerald-800 text-sm leading-relaxed">
                  <strong className="block mb-1 font-semibold flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" />
                    AI Feedback
                  </strong>
                  {session.feedback}
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="space-y-6">
          <h2 className="text-lg font-bold font-display text-slate-900 px-2">Transcript</h2>
          
          {session.messages && session.messages.length > 0 ? (
            session.messages.map((msg: any) => (
              <div 
                key={msg.id} 
                className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
              >
                <div className={`w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center ${
                  msg.role === 'user' ? 'bg-blue-100 text-blue-600' : 'bg-white border border-slate-200 text-slate-600'
                }`}>
                  {msg.role === 'user' ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
                </div>
                
                <div className={`flex flex-col max-w-[80%] ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className={`p-5 rounded-2xl ${
                    msg.role === 'user' 
                      ? 'bg-primary text-white rounded-tr-sm' 
                      : 'bg-white border border-border/50 shadow-sm rounded-tl-sm'
                  }`}>
                    <p className="leading-relaxed">{msg.content}</p>
                    {msg.audioUrl && (
                      <button className={`mt-3 flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-lg transition-colors ${
                        msg.role === 'user' ? 'bg-white/20 hover:bg-white/30' : 'bg-slate-100 hover:bg-slate-200'
                      }`}>
                        <Play className="w-3 h-3 fill-current" />
                        Play Audio
                      </button>
                    )}
                  </div>
                  
                  {msg.correction && (
                    <div className="mt-2 text-sm bg-orange-50 text-orange-800 px-4 py-2 rounded-lg border border-orange-100 max-w-md">
                      <span className="font-bold text-xs uppercase tracking-wide opacity-70 block mb-1">Correction</span>
                      {msg.correction}
                    </div>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12 text-slate-400">
              No messages found in this session.
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

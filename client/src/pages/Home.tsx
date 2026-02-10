import { Link } from "wouter";
import { Navbar } from "@/components/Navbar";
import { Mic, Globe, Zap, ArrowRight, Smartphone, MessageCircle } from "lucide-react";
import { motion } from "framer-motion";

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-32">
        <div className="absolute inset-0 bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px] opacity-50" />
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center text-center z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-sm font-medium mb-6">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
              </span>
              Now Available on Telegram
            </span>
            <h1 className="text-5xl md:text-7xl font-display font-bold text-slate-900 tracking-tight leading-tight mb-6">
              Master a Language <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">
                With Your Voice
              </span>
            </h1>
            <p className="text-xl text-slate-600 max-w-2xl mx-auto mb-10 leading-relaxed">
              An AI-powered conversation partner that helps you practice pronunciation, 
              learn vocabulary, and build confidence through natural dialogue.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button className="px-8 py-4 rounded-xl bg-primary text-white font-semibold text-lg shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2">
                <Smartphone className="w-5 h-5" />
                Start on Telegram
              </button>
              <Link href="/dashboard">
                <button className="px-8 py-4 rounded-xl bg-white text-slate-700 font-semibold text-lg border border-slate-200 shadow-sm hover:bg-slate-50 hover:border-slate-300 transition-all flex items-center justify-center gap-2">
                  <LayoutDashboard className="w-5 h-5" />
                  View Dashboard
                </button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-display font-bold text-slate-900 mb-4">Everything you need to become fluent</h2>
            <p className="text-slate-600 max-w-2xl mx-auto">Our AI bot adapts to your level and provides instant feedback.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <FeatureCard 
              icon={<Mic className="w-8 h-8 text-blue-500" />}
              title="Voice Interaction"
              description="Speak naturally and get instant feedback on your pronunciation and intonation."
            />
            <FeatureCard 
              icon={<Globe className="w-8 h-8 text-purple-500" />}
              title="Real Scenarios"
              description="Practice ordering food, job interviews, or casual chat in realistic contexts."
            />
            <FeatureCard 
              icon={<Zap className="w-8 h-8 text-amber-500" />}
              title="Instant Correction"
              description="Get gentle corrections on grammar and vocabulary mistakes as you chat."
            />
          </div>
        </div>
      </section>
      
      {/* Decorative Bottom Section */}
      <section className="py-24 bg-slate-900 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/20 blur-3xl rounded-full translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-accent/20 blur-3xl rounded-full -translate-x-1/2 translate-y-1/2" />
        
        <div className="max-w-4xl mx-auto px-4 text-center relative z-10">
          <h2 className="text-4xl font-display font-bold mb-6">Ready to improve your speaking skills?</h2>
          <p className="text-slate-400 mb-10 text-lg">Join thousands of students practicing daily with LinguaBot.</p>
          <button className="px-8 py-4 rounded-xl bg-white text-slate-900 font-bold hover:bg-blue-50 transition-colors inline-flex items-center gap-2">
            Try it for free <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </section>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
  function LayoutDashboard(props: any) { return <div {...props}></div> }
  return (
    <div className="p-8 rounded-2xl bg-slate-50 border border-slate-100 hover:border-blue-100 hover:shadow-xl hover:shadow-blue-900/5 transition-all duration-300 group">
      <div className="w-14 h-14 bg-white rounded-xl shadow-sm flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
        {icon}
      </div>
      <h3 className="text-xl font-bold font-display text-slate-900 mb-3">{title}</h3>
      <p className="text-slate-600 leading-relaxed">{description}</p>
    </div>
  );
}

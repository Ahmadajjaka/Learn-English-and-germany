import { UserStats } from "@shared/schema";
import { MessageSquare, BookOpen, Clock, Trophy } from "lucide-react";
import { motion } from "framer-motion";

interface StatsOverviewProps {
  stats: UserStats;
}

export function StatsOverview({ stats }: StatsOverviewProps) {
  const items = [
    {
      label: "Total Sessions",
      value: stats.totalSessions,
      icon: MessageSquare,
      color: "bg-blue-100 text-blue-600",
    },
    {
      label: "Messages Exchanged",
      value: stats.totalMessages,
      icon: Clock,
      color: "bg-indigo-100 text-indigo-600",
    },
    {
      label: "Vocabulary Learned",
      value: stats.vocabularyCount,
      icon: BookOpen,
      color: "bg-emerald-100 text-emerald-600",
    },
    {
      label: "Current Streak",
      value: "3 Days", // Mock value as it's not in schema yet
      icon: Trophy,
      color: "bg-amber-100 text-amber-600",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {items.map((item, index) => (
        <motion.div
          key={item.label}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          className="bg-white rounded-2xl p-6 border border-border/50 shadow-sm hover:shadow-md transition-shadow"
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">{item.label}</p>
              <h3 className="text-3xl font-bold mt-2 font-display">{item.value}</h3>
            </div>
            <div className={`p-3 rounded-xl ${item.color}`}>
              <item.icon className="w-6 h-6" />
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

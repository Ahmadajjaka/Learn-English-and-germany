import { useState } from "react";
import { Send, Loader2 } from "lucide-react";
import { useTelegramAuth } from "@/hooks/use-dashboard";
import { useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";

export function TelegramLogin() {
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const { login } = useTelegramAuth();
  const queryClient = useQueryClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    setIsLoading(true);
    setError("");

    try {
      // Check if user exists first
      const url = buildUrl(api.users.getByTelegramId.path, { telegramId: input });
      const res = await fetch(url);
      
      if (res.status === 404) {
        setError("User not found. Please start the bot on Telegram first.");
      } else if (res.ok) {
        // Prefetch user data
        await queryClient.prefetchQuery({
          queryKey: [api.users.getByTelegramId.path, input],
          queryFn: async () => {
             const data = await res.json();
             return api.users.getByTelegramId.responses[200].parse(data);
          }
        });
        login(input);
      } else {
        throw new Error("Failed to verify user");
      }
    } catch (err) {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto w-full bg-white p-8 rounded-2xl shadow-xl border border-border/50">
      <div className="text-center mb-8">
        <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4">
          <Send className="w-8 h-8 text-primary ml-1" />
        </div>
        <h2 className="text-2xl font-bold font-display text-slate-900">Sign in to Dashboard</h2>
        <p className="text-slate-500 mt-2">Enter your Telegram ID to access your progress</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">Telegram ID</label>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="e.g. 123456789"
            className="w-full px-4 py-3 rounded-xl border border-border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            disabled={isLoading}
          />
        </div>

        {error && (
          <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg flex items-center">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-3 px-4 bg-primary text-white rounded-xl font-semibold hover:bg-blue-600 focus:ring-4 focus:ring-blue-100 transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Verifying...
            </>
          ) : (
            "Access Dashboard"
          )}
        </button>
      </form>
      
      <p className="text-center text-xs text-slate-400 mt-6">
        Don't have an ID? Start the bot on Telegram and type /id
      </p>
    </div>
  );
}

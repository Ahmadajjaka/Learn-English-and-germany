import { useQuery } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { useLocation } from "wouter";
import { useState, useEffect } from "react";

// Helper hook for mock auth
export function useTelegramAuth() {
  const [telegramId, setTelegramId] = useState<string | null>(() => 
    localStorage.getItem("telegram_id")
  );
  const [, setLocation] = useLocation();

  const login = (id: string) => {
    localStorage.setItem("telegram_id", id);
    setTelegramId(id);
    setLocation("/dashboard");
  };

  const logout = () => {
    localStorage.removeItem("telegram_id");
    setTelegramId(null);
    setLocation("/");
  };

  return { telegramId, login, logout, isAuthenticated: !!telegramId };
}

// Data Hooks

export function useUser(telegramId: string | null) {
  return useQuery({
    queryKey: [api.users.getByTelegramId.path, telegramId],
    queryFn: async () => {
      if (!telegramId) return null;
      const url = buildUrl(api.users.getByTelegramId.path, { telegramId });
      const res = await fetch(url);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch user");
      return api.users.getByTelegramId.responses[200].parse(await res.json());
    },
    enabled: !!telegramId,
  });
}

export function useUserStats(telegramId: string | null) {
  return useQuery({
    queryKey: [api.users.stats.path, telegramId],
    queryFn: async () => {
      if (!telegramId) return null;
      const url = buildUrl(api.users.stats.path, { telegramId });
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch stats");
      return api.users.stats.responses[200].parse(await res.json());
    },
    enabled: !!telegramId,
  });
}

export function useSessions(telegramId: string | null) {
  return useQuery({
    queryKey: [api.sessions.list.path, telegramId],
    queryFn: async () => {
      if (!telegramId) return [];
      const url = buildUrl(api.sessions.list.path, { telegramId });
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch sessions");
      return api.sessions.list.responses[200].parse(await res.json());
    },
    enabled: !!telegramId,
  });
}

export function useSession(id: number) {
  return useQuery({
    queryKey: [api.sessions.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.sessions.get.path, { id });
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch session details");
      return api.sessions.get.responses[200].parse(await res.json());
    },
  });
}

export function useVocabularies(telegramId: string | null) {
  return useQuery({
    queryKey: [api.vocabularies.list.path, telegramId],
    queryFn: async () => {
      if (!telegramId) return [];
      const url = buildUrl(api.vocabularies.list.path, { telegramId });
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch vocabularies");
      return api.vocabularies.list.responses[200].parse(await res.json());
    },
    enabled: !!telegramId,
  });
}

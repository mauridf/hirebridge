"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { apiFetch, setApiToken } from "@/lib/api";
import type { LoginResponse, UserInfo } from "@/lib/auth-types";

interface AuthContextValue {
  user: UserInfo | null;
  accessToken: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<LoginResponse>;
  verifyMfa: (userId: string, code: string) => Promise<LoginResponse>;
  logout: () => Promise<void>;
  refresh: () => Promise<boolean>;
  setSession: (accessToken: string, user: UserInfo) => void;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = React.useState<UserInfo | null>(null);
  const [accessToken, setAccessToken] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  // Na montagem, tenta renovar a sessão via cookie httpOnly (BFF).
  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/auth/refresh", { method: "POST" });
        if (res.ok) {
          const data = (await res.json()) as { accessToken: string; user: UserInfo };
          if (!cancelled) {
            setApiToken(data.accessToken);
            setAccessToken(data.accessToken);
            setUser(data.user);
          }
        }
      } catch {
        // sem sessão
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const setSession = React.useCallback((token: string, u: UserInfo) => {
    setApiToken(token);
    setAccessToken(token);
    setUser(u);
  }, []);

  const login = React.useCallback(async (email: string, password: string) => {
    const data = await apiFetch<LoginResponse>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });

    if (!data.requiresMfa) {
      // Persiste refresh token em cookie httpOnly via BFF
      await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
          user: data.user,
        }),
      });
      setApiToken(data.accessToken);
      setAccessToken(data.accessToken);
      setUser(data.user);
    }

    return data;
  }, []);

  const verifyMfa = React.useCallback(async (userId: string, code: string) => {
    const data = await apiFetch<LoginResponse>("/api/v1/auth/mfa/verify", {
      method: "POST",
      body: JSON.stringify({ userId, code }),
    });
    await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        user: data.user,
      }),
    });
    setApiToken(data.accessToken);
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data;
  }, []);

  const refresh = React.useCallback(async () => {
    try {
      const res = await fetch("/api/auth/refresh", { method: "POST" });
      if (!res.ok) return false;
      const data = (await res.json()) as { accessToken: string; user: UserInfo };
      setApiToken(data.accessToken);
      setAccessToken(data.accessToken);
      setUser(data.user);
      return true;
    } catch {
      return false;
    }
  }, []);

  const logout = React.useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      setApiToken(null);
      setAccessToken(null);
      setUser(null);
      router.push("/entrar");
    }
  }, [router]);

  const value: AuthContextValue = {
    user,
    accessToken,
    isLoading,
    login,
    verifyMfa,
    logout,
    refresh,
    setSession,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth deve ser usado dentro de AuthProvider");
  return ctx;
}
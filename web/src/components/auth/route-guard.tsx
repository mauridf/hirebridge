"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/auth-provider";

interface RouteGuardProps {
  children: React.ReactNode;
  requireSuperAdmin?: boolean;
}

export function RouteGuard({ children, requireSuperAdmin = false }: RouteGuardProps) {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  React.useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace(`/entrar?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    if (requireSuperAdmin && !user.isSuperAdmin) {
      router.replace("/app");
    }
  }, [user, isLoading, router, requireSuperAdmin]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="font-body text-body-md text-light-on-surface-variant">
          Carregando...
        </p>
      </div>
    );
  }

  if (!user) return null;
  if (requireSuperAdmin && !user.isSuperAdmin) return null;

  return <>{children}</>;
}
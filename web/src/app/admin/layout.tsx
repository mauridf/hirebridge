import * as React from "react";
import { RouteGuard } from "@/components/auth/route-guard";
import { AdminLayout } from "@/components/layout/admin-layout";

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RouteGuard requireSuperAdmin>
      <AdminLayout>{children}</AdminLayout>
    </RouteGuard>
  );
}

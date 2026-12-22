import { RouteGuard } from "@/components/auth/route-guard";

export default function CompanyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RouteGuard>{children}</RouteGuard>;
}
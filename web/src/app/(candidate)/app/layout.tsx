import { RouteGuard } from "@/components/auth/route-guard";
import { CandidateSidebar } from "@/components/candidate/candidate-sidebar";
import { CandidateTopbar } from "@/components/candidate/candidate-topbar";

export default function CandidateAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RouteGuard>
      <div className="flex min-h-screen bg-light-surface-container">
        <CandidateSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <CandidateTopbar />
          <main className="w-full max-w-250 p-gutter-xl">{children}</main>
        </div>
      </div>
    </RouteGuard>
  );
}
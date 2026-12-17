import Link from "next/link";
import { cn } from "@/lib/utils";

interface AppLayoutProps {
  children: React.ReactNode;
  sidebar?: React.ReactNode;
  className?: string;
}

export function AppLayout({ children, sidebar, className }: AppLayoutProps) {
  return (
    <div className={cn("flex min-h-screen bg-light-surface-container", className)}>
      {sidebar && (
        <aside className="hidden w-64 shrink-0 border-r border-light-outline-variant bg-light-surface p-gutter-md lg:flex lg:flex-col lg:justify-between">
          {sidebar}
        </aside>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between gap-gutter-md border-b border-light-outline-variant bg-light-surface px-gutter-xl">
          <Link href="/app" className="flex items-center gap-2.5">
            <svg
              width="28"
              height="20"
              viewBox="0 0 32 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M3 20C3 10.611 8.82 3 16 3C23.18 3 29 10.611 29 20"
                stroke="#00A6A6"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <path
                d="M9 20C9 14.477 12.134 10 16 10C19.866 10 23 14.477 23 20"
                stroke="#0B1B33"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
            <span className="font-headline text-headline-sm text-navy-900">
              HireBridge
            </span>
          </Link>
        </header>
        <main className="flex-1 p-gutter-xl">{children}</main>
      </div>
    </div>
  );
}
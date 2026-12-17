import Link from "next/link";
import { cn } from "@/lib/utils";

interface AuthLayoutProps {
  children: React.ReactNode;
  title: string;
  description?: string;
  className?: string;
}

export function AuthLayout({
  children,
  title,
  description,
  className,
}: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col justify-between bg-light-surface-container-low p-gutter-lg">
      <header className="mx-auto flex w-full max-w-[1200px] items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
        >
          <svg
            width="32"
            height="24"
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
        <Link
          href="/"
          className="font-label text-label-md text-light-on-surface-variant hover:text-navy-900"
        >
          Voltar ao início
        </Link>
      </header>

      <main className={cn("mx-auto my-gutter-xl w-full max-w-md", className)}>
        <section className="flex flex-col gap-gutter-lg rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl shadow-sm">
          <header className="flex flex-col gap-1.5">
            <h1 className="font-headline text-headline-md text-navy-900">
              {title}
            </h1>
            {description && (
              <p className="font-body text-body-md text-light-on-surface-variant">
                {description}
              </p>
            )}
          </header>
          {children}
        </section>
      </main>

      <footer className="text-center font-body text-body-sm text-light-on-surface-variant">
        <span>
          Sessão protegida com criptografia e verificação em duas etapas ·{" "}
          <Link
            href="/legal/privacidade"
            className="underline hover:text-light-on-surface"
          >
            Privacidade (LGPD)
          </Link>
        </span>
      </footer>
    </div>
  );
}
import Link from "next/link";
import { company } from "@/content/site";
import { signOut } from "@/lib/auth-actions";

export default function AccountLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-dvh bg-surface-2">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2.5 focus:text-white"
      >
        Skip to content
      </a>
      <header className="material-bar border-b border-line md:sticky md:top-0 md:z-40">
        <nav
          aria-label="Account"
          className="mx-auto flex min-h-14 max-w-[1120px] flex-wrap items-center justify-between gap-4 px-6"
        >
          <Link
            href="/"
            className="inline-flex min-h-11 items-center text-[20px] font-bold tracking-[-0.02em] text-ink hover:text-ink hover:no-underline"
          >
            {company.brand}
            <span className="sr-only"> Home</span>
          </Link>
          <div className="flex items-center gap-5 text-[14px]">
            <Link href="/courses/" className="inline-flex min-h-11 items-center text-ink-2 hover:text-ink">
              Browse courses
            </Link>
            
            <form action={signOut}>
              <button type="submit" className="inline-flex min-h-11 cursor-pointer items-center text-ink-2 hover:text-ink">
                Sign out
              </button>
            </form>
          </div>
        </nav>
      </header>
      {children}
    </div>
  );
}

import Link from "next/link";
import { company } from "@/content/site";
import { NavLinks } from "./NavLinks";

export function SiteHeader() {
  return (
    <header className="material-bar border-b border-line md:sticky md:top-0 md:z-40">
      <nav
        aria-label="Main"
        className="mx-auto flex min-h-14 max-w-[1120px] flex-wrap items-center justify-between gap-x-4 px-6 py-1"
      >
        <Link
          href="/"
          className="inline-flex min-h-11 items-center text-[20px] font-bold tracking-[-0.02em] text-ink hover:text-ink hover:no-underline"
        >
          {company.brand}
          <span className="sr-only"> Home</span>
        </Link>
        {/* On phones the links drop to their own full-width row under logo + actions. */}
        <div className="max-md:order-last max-md:w-full max-md:border-t max-md:border-line-2">
          <NavLinks />
        </div>
        <div className="flex items-center gap-3">
          <Link href="/account/" className="inline-flex min-h-11 items-center text-[14px] text-ink-2 hover:text-ink">
            Sign in
          </Link>
          <Link href="/courses/" className="btn btn-primary btn-sm">
            Explore AI
          </Link>
        </div>
      </nav>
    </header>
  );
}

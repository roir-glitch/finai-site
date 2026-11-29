import Link from "next/link";
import { signOut } from "@/lib/auth-actions";

export default function PartnersLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-dvh bg-surface-2">
      <header className="material-bar border-b border-line">
        <nav aria-label="Partners" className="mx-auto flex min-h-14 max-w-[1120px] flex-wrap items-center justify-between gap-4 px-6">
          <div className="flex items-center gap-6">
            <span className="text-[20px] font-bold tracking-[-0.02em]">FINAI. <span className="text-[15px] font-medium text-muted">Partners</span></span>
            <Link href="/partners/" className="text-[14px] text-ink-2">Dashboard</Link>
            <Link href="/partners/links/" className="text-[14px] text-ink-2">Payment links</Link>
          </div>
          <form action={signOut}>
            <button type="submit" className="inline-flex min-h-11 cursor-pointer items-center text-[14px] text-ink-2 hover:text-ink">Sign out</button>
          </form>
        </nav>
      </header>
      <main id="content" className="mx-auto max-w-[1120px] px-6 pt-10 pb-20">{children}</main>
    </div>
  );
}

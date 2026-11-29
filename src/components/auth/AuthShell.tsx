import Link from "next/link";

/** Centered sign-in layout shared by the three separate sign-in pages. */
export function AuthShell({ eyebrow, title, children }: { eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-surface-2">
      <header className="mx-auto flex h-14 max-w-[1120px] items-center px-6">
        <Link href="/" className="text-[20px] font-bold tracking-[-0.02em] text-ink hover:text-ink hover:no-underline">FINAI.</Link>
      </header>
      <main id="content" className="mx-auto max-w-[440px] px-6 pt-16 pb-20">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-2 text-[40px] leading-[1.1] font-bold tracking-[-0.03em]">{title}</h1>
        {children}
      </main>
    </div>
  );
}

import Link from "next/link";
import { company, legalNav, mainNav } from "@/content/site";

const linkClass = "inline-flex min-h-11 items-center text-ink-2 hover:text-ink md:min-h-8";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface-2">
      <div className="mx-auto flex max-w-[1120px] flex-wrap gap-12 px-6 pt-14 pb-10 text-[13px] leading-[1.6] text-muted">
        <div className="flex-[2_1_280px]">
          <p className="text-[18px] font-bold text-ink">{company.brand}</p>
          <p className="mt-3 max-w-[340px]">{company.tagline}</p>
          <address className="mt-3 not-italic">
            {company.addressLine1}, {company.addressLine2}
          </address>
        </div>
        <nav aria-labelledby="footer-nav" className="flex flex-[1_1_140px] flex-col">
          <h2 id="footer-nav" className="mb-1 text-[13px] font-semibold text-ink">
            Navigate
          </h2>
          <ul>
            {mainNav.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={linkClass}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-labelledby="footer-legal" className="flex flex-[1_1_140px] flex-col">
          <h2 id="footer-legal" className="mb-1 text-[13px] font-semibold text-ink">
            Legal
          </h2>
          <ul>
            {legalNav.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={linkClass}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex flex-[1_1_180px] flex-col">
          <h2 className="mb-1 text-[13px] font-semibold text-ink">Connect</h2>
          <a href={`mailto:${company.email}`} className={linkClass}>
            {company.email}
          </a>
        </div>
      </div>
      <div className="mx-auto flex max-w-[1120px] flex-wrap justify-between gap-2 border-t border-line px-6 pt-4 pb-8 text-[12px] text-muted">
        <span>{company.copyright}</span>
        <span>{company.region}</span>
      </div>
    </footer>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { getCategory } from "@/content/categories";
import { getCourse } from "@/content/courses";
import type { Course } from "@/content/types";
import { formatUsd } from "@/lib/format";
import { demoCustomer, demoOwnedCourses, demoPurchases } from "@/mocks/account";

export const metadata: Metadata = { title: "My courses" };

const sideNav = [
  { href: "#my-courses", label: "My courses", current: true },
  { href: "#purchases", label: "Purchases & invoices" },
  { href: "#profile", label: "Profile" },
  { href: "#support", label: "Support & refunds" },
];

function formatDate(iso: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export default function AccountPage() {
  const owned = demoOwnedCourses
    .map((o) => ({ course: getCourse(o.slug), source: o.source }))
    .filter((o): o is { course: Course; source: typeof o.source } => Boolean(o.course));

  return (
    <div className="mx-auto flex max-w-[1120px] flex-wrap gap-10 px-6 pt-12 pb-20">
      <aside className="max-w-[240px] flex-[1_1_200px] max-md:max-w-none">
        <p className="mb-4 text-[13px] text-muted">Your account</p>
        <nav aria-label="Account sections">
          <ul className="flex flex-col gap-1 text-[15px] max-md:flex-row max-md:flex-wrap">
            {sideNav.map((n) => (
              <li key={n.href}>
                <a
                  href={n.href}
                  aria-current={n.current ? "true" : undefined}
                  className={`flex min-h-11 items-center rounded-[12px] px-3.5 hover:no-underline ${
                    n.current ? "bg-surface font-semibold text-ink" : "text-ink-2 hover:bg-white/60 hover:text-ink"
                  }`}
                >
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      <main id="content" tabIndex={-1} className="min-w-0 flex-[999_1_560px] outline-none">
        <div
          id="demo-notice"
          role="note"
          className="mb-8 flex gap-3 rounded-[16px] border border-line bg-surface px-5 py-4 text-[14px] text-ink-2"
        >
          <Icon name="info" size={20} className="mt-0.5 shrink-0" />
          <p>
            <strong className="font-semibold text-ink">Demo data.</strong> This is a preview with made-up example
            content. Sign-in, reading, downloads and invoices are not connected yet.
          </p>
        </div>

        <section id="my-courses" aria-labelledby="my-courses-title">
          <h1 id="my-courses-title" className="text-[40px] leading-[1.1] font-bold tracking-[-0.03em]">
            My courses.
          </h1>
          <p className="mt-2.5 text-[17px] text-muted">Read online or download. Your access never expires.</p>

          <div className="mt-8 grid grid-cols-[repeat(auto-fill,minmax(min(260px,100%),1fr))] gap-4">
            {owned.map(({ course, source }) => {
              const cat = getCategory(course.category);
              return (
                <div key={course.slug} className="overflow-hidden rounded-[20px] bg-surface shadow-[var(--shadow-card)]">
                  <div className="flex h-[120px] items-end p-4" style={{ background: cat.tint }}>
                    <span
                      className="rounded-full bg-white/70 px-2.5 py-1 text-[12px] font-semibold"
                      style={{ color: cat.ink }}
                    >
                      {cat.name}
                    </span>
                  </div>
                  <div className="p-5">
                    <h2 className="text-[18px] leading-[1.3] font-semibold">{course.title}</h2>
                    <p className="mt-1.5 text-[13px] text-muted">
                      {course.pages} pages · {source}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2.5">
                      <a href="#demo-notice" className="btn btn-primary btn-md">
                        Read<span className="sr-only"> {course.title} (demo)</span>
                      </a>
                      <a href="#demo-notice" className="btn btn-secondary btn-md">
                        Download PDF<span className="sr-only"> of {course.title} (demo)</span>
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section id="purchases" aria-labelledby="purchases-title" className="mt-14">
          <h2 id="purchases-title" className="text-[24px] font-semibold tracking-[-0.01em]">
            Purchases &amp; invoices
          </h2>
          {/* relative: keeps the absolutely-positioned sr-only labels inside the scroll box at 375px */}
          <div className="relative mt-4 overflow-x-auto rounded-[20px] bg-surface" tabIndex={0} role="region" aria-labelledby="purchases-title">
            <table className="w-full min-w-[560px] border-collapse text-[15px]">
              <thead>
                <tr className="text-left text-[13px] text-muted">
                  <th scope="col" className="px-5 py-4 font-medium">Date</th>
                  <th scope="col" className="px-5 py-4 font-medium">Item</th>
                  <th scope="col" className="px-5 py-4 font-medium">Amount</th>
                  <th scope="col" className="px-5 py-4 font-medium">Card</th>
                  <th scope="col" className="px-5 py-4 font-medium">Invoice</th>
                </tr>
              </thead>
              <tbody>
                {demoPurchases.map((p) => (
                  <tr key={p.id} className="border-t border-line-2">
                    <td className="px-5 py-4 whitespace-nowrap">{formatDate(p.date)}</td>
                    <td className="px-5 py-4">{p.item}</td>
                    <td className="px-5 py-4">{formatUsd(p.amountCents)}</td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span aria-hidden="true">•••• </span>
                      <span className="sr-only">Card ending in </span>
                      {p.cardLast4}
                    </td>
                    <td className="px-5 py-4">
                      <a href="#demo-notice" className="inline-flex min-h-11 items-center">
                        Download<span className="sr-only"> invoice {p.invoiceNumber} (demo)</span>
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-[13px] text-muted">
            Questions about a charge or want a refund within 180 days? <Link href="/contact/">Contact support</Link>
          </p>
        </section>

        <section id="profile" aria-labelledby="profile-title" className="mt-14">
          <h2 id="profile-title" className="text-[24px] font-semibold tracking-[-0.01em]">
            Profile
          </h2>
          <dl className="mt-4 grid gap-4 rounded-[20px] bg-surface p-6 text-[15px] sm:grid-cols-2">
            <div>
              <dt className="text-[13px] text-muted">Name</dt>
              <dd className="mt-1">{demoCustomer.name}</dd>
            </div>
            <div>
              <dt className="text-[13px] text-muted">Email</dt>
              <dd className="mt-1 break-all">{demoCustomer.email}</dd>
            </div>
          </dl>
        </section>

        <section id="support" aria-labelledby="support-title" className="mt-14">
          <h2 id="support-title" className="text-[24px] font-semibold tracking-[-0.01em]">
            Support &amp; refunds
          </h2>
          <div className="mt-4 rounded-[20px] bg-surface p-6 text-[15px] leading-normal text-ink-2">
            <p>
              Questions about a charge or want a refund within 180 days? <Link href="/contact/">Contact support</Link>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

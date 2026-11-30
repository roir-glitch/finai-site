import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { requireCustomer } from "@/lib/auth";
import { supabaseConfigured } from "@/lib/env";
import { formatUsd } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My courses" };
export const dynamic = "force-dynamic";

const sideNav = [
  { href: "#my-courses", label: "My courses", current: true },
  { href: "#purchases", label: "Purchases & invoices" },
  { href: "#profile", label: "Profile" },
  { href: "#support", label: "Support & refunds" },
];

interface OwnedCourse {
  id: string;
  slug: string;
  title: string;
  category: { name: string; tint: string; ink: string } | null;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

export default async function AccountPage() {
  if (!supabaseConfigured) {
    return (
      <div className="mx-auto max-w-[760px] px-6 pt-16 pb-20">
        <h1 className="text-[40px] leading-[1.1] font-bold tracking-[-0.03em]">My courses.</h1>
        <p role="status" className="mt-6 flex gap-3 rounded-[16px] bg-surface p-5 text-[15px] text-ink-2">
          <Icon name="info" size={20} className="mt-0.5 shrink-0" />
          The customer area is not connected to the database yet.
        </p>
      </div>
    );
  }

  const user = await requireCustomer();
  const supabase = await createClient();

  const [{ data: ents }, { data: orders }, { data: profile }] = await Promise.all([
    supabase
      .from("entitlements")
      .select("course_id, courses(id, slug, title, categories(name, tint, ink))")
      .eq("customer_id", user.id)
      .is("revoked_at", null),
    supabase
      .from("orders")
      .select("id, ref, created_at, amount_cents, status, card_last4, course_ids, bundles(name), courses(title), invoices(number)")
      .eq("customer_id", user.id)
      .neq("status", "pending")
      .order("created_at", { ascending: false }),
    supabase.from("profiles").select("full_name, email").eq("id", user.id).maybeSingle(),
  ]);

  const owned: OwnedCourse[] = (ents ?? [])
    .map((e) => {
      const c = e.courses as unknown as { id: string; slug: string; title: string; categories: OwnedCourse["category"] } | null;
      return c ? { id: c.id, slug: c.slug, title: c.title, category: c.categories } : null;
    })
    .filter((x): x is OwnedCourse => Boolean(x));

  const courseIds = owned.map((c) => c.id);
  const [{ data: lessons }, { data: progress }] = courseIds.length
    ? await Promise.all([
        supabase.from("lessons").select("id, course_id").in("course_id", courseIds).eq("status", "published"),
        supabase.from("lesson_progress").select("lesson_id").eq("customer_id", user.id),
      ])
    : [{ data: [] }, { data: [] }];
  const done = new Set((progress ?? []).map((p) => p.lesson_id));
  const stats = new Map<string, { total: number; done: number }>();
  for (const l of lessons ?? []) {
    const s = stats.get(l.course_id) ?? { total: 0, done: 0 };
    s.total++;
    if (done.has(l.id)) s.done++;
    stats.set(l.course_id, s);
  }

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
        <section id="my-courses" aria-labelledby="my-courses-title">
          <h1 id="my-courses-title" className="text-[40px] leading-[1.1] font-bold tracking-[-0.03em]">
            My courses.
          </h1>
          <p className="mt-2.5 text-[17px] text-muted">Watch the lessons, take the quiz at the end of each one, and pick up where you left off.</p>

          {owned.length === 0 ? (
            <p className="mt-8 rounded-[20px] bg-surface p-6 text-[15px] text-ink-2">
              You don&apos;t have any courses yet. <Link href="/courses/">Browse courses</Link>
            </p>
          ) : (
            <div className="mt-8 grid grid-cols-[repeat(auto-fill,minmax(min(260px,100%),1fr))] gap-4">
              {owned.map((c) => {
                const s = stats.get(c.id) ?? { total: 0, done: 0 };
                const pct = s.total ? Math.round((s.done / s.total) * 100) : 0;
                return (
                  <div key={c.id} className="overflow-hidden rounded-[20px] bg-surface shadow-[var(--shadow-card)]">
                    <div className="flex h-[120px] items-end p-4" style={{ background: c.category?.tint ?? "#f5f5f7" }}>
                      <span className="rounded-full bg-white/70 px-2.5 py-1 text-[12px] font-semibold" style={{ color: c.category?.ink ?? "#1d1d1f" }}>
                        {c.category?.name}
                      </span>
                    </div>
                    <div className="p-5">
                      <h2 className="text-[18px] leading-[1.3] font-semibold">{c.title}</h2>
                      <p className="mt-1.5 text-[13px] text-muted">
                        {s.total ? `${s.done} of ${s.total} lessons · ${pct}%` : "Lessons are being prepared"}
                      </p>
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
                        <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                      </div>
                      <Link href={`/account/courses/${c.slug}/`} className="btn btn-primary btn-md mt-4">
                        {s.done ? "Continue" : "Start"}<span className="sr-only"> {c.title}</span>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section id="purchases" aria-labelledby="purchases-title" className="mt-14">
          <h2 id="purchases-title" className="text-[24px] font-semibold tracking-[-0.01em]">Purchases &amp; invoices</h2>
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
                {(orders ?? []).length === 0 && (
                  <tr className="border-t border-line-2">
                    <td colSpan={5} className="px-5 py-4 text-muted">No purchases yet.</td>
                  </tr>
                )}
                {(orders ?? []).map((o) => {
                  const item =
                    (o.bundles as unknown as { name: string } | null)?.name ??
                    (o.courses as unknown as { title: string } | null)?.title ??
                    "Courses";
                  const inv = (o.invoices as unknown as { number: number }[] | { number: number } | null);
                  const invNo = Array.isArray(inv) ? inv[0]?.number : inv?.number;
                  return (
                    <tr key={o.id} className="border-t border-line-2">
                      <td className="px-5 py-4 whitespace-nowrap">{formatDate(o.created_at)}</td>
                      <td className="px-5 py-4">
                        {item}
                        {o.status !== "approved" && <span className="ml-2 text-[13px] text-muted">({o.status})</span>}
                      </td>
                      <td className="px-5 py-4">{formatUsd(o.amount_cents)}</td>
                      <td className="px-5 py-4 whitespace-nowrap">{o.card_last4 ? <>•••• {o.card_last4}</> : "—"}</td>
                      <td className="px-5 py-4">{invNo ? <a href={`/invoices/${invNo}`} target="_blank" rel="noopener">#{invNo} PDF</a> : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section id="profile" aria-labelledby="profile-title" className="mt-14">
          <h2 id="profile-title" className="text-[24px] font-semibold tracking-[-0.01em]">Profile</h2>
          <dl className="mt-4 grid gap-4 rounded-[20px] bg-surface p-6 text-[15px] sm:grid-cols-2">
            <div>
              <dt className="text-[13px] text-muted">Name</dt>
              <dd className="mt-1">{profile?.full_name || "—"}</dd>
            </div>
            <div>
              <dt className="text-[13px] text-muted">Email</dt>
              <dd className="mt-1 break-all">{profile?.email ?? user.email}</dd>
            </div>
          </dl>
        </section>

        <section id="support" aria-labelledby="support-title" className="mt-14">
          <h2 id="support-title" className="text-[24px] font-semibold tracking-[-0.01em]">Support &amp; refunds</h2>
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

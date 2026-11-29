import { requireStaff } from "@/lib/auth";
import { PageTitle } from "@/components/admin/ui";
import { formatUsd } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function AdminHome() {
  await requireStaff();
  const db = createAdminClient();
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const [{ data: approved }, { count: customers }, { count: partners }, { data: lessons }] = await Promise.all([
    db.from("orders").select("amount_cents").eq("status", "approved").gte("created_at", since),
    db.from("profiles").select("id", { count: "exact", head: true }).eq("role", "customer"),
    db.from("affiliates").select("id", { count: "exact", head: true }).eq("status", "active"),
    db.from("lessons").select("course_id"),
  ]);
  const revenue = (approved ?? []).reduce((s, o) => s + o.amount_cents, 0);
  const coursesWithLessons = new Set((lessons ?? []).map((l) => l.course_id)).size;
  const tiles = [
    ["Revenue, last 30 days", formatUsd(revenue)],
    ["Approved orders, last 30 days", String(approved?.length ?? 0)],
    ["Customers", String(customers ?? 0)],
    ["Active partners", String(partners ?? 0)],
    ["Courses with lessons", `${coursesWithLessons} / 16`],
    ["Lessons loaded", String(lessons?.length ?? 0)],
  ];
  return (
    <>
      <PageTitle title="Dashboard." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tiles.map(([k, v]) => (
          <div key={k} className="rounded-[20px] bg-surface p-6"><p className="text-[13px] text-muted">{k}</p><p className="mt-1 text-[32px] font-bold tracking-[-0.02em]">{v}</p></div>
        ))}
      </div>
    </>
  );
}

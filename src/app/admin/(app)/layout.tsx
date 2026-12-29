import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { signOut } from "@/lib/auth-actions";
import { supabaseConfigured } from "@/lib/env";

const nav = [
  ["/admin/", "Dashboard"],
  ["/admin/orders/", "Orders"],
  ["/admin/blocked/", "Blocked"],
  ["/admin/links/", "Payment links"],
  ["/admin/customers/", "Customers"],
  ["/admin/import/", "Import"],
  ["/admin/affiliates/", "Partners"],
  ["/admin/courses/", "Courses"],
  ["/admin/content/", "Content"],
  ["/admin/media/", "Narration"],
  ["/admin/bundles/", "Bundles"],
  ["/admin/shopify/", "Processors"],
  ["/admin/marketing/", "Marketing"],
  ["/admin/staff/", "Staff"],
  ["/admin/logs/", "Logs"],
] as const;

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  if (!supabaseConfigured) {
    return <main className="mx-auto max-w-[680px] px-6 pt-20 text-[17px]">The back office is not connected to the database yet.</main>;
  }
  const me = await requireStaff();
  return (
    <div className="min-h-dvh bg-surface-2">
      <header className="border-b border-line bg-white">
        <nav aria-label="Back office" className="mx-auto flex min-h-14 max-w-[1680px] flex-wrap items-center gap-x-5 gap-y-1 px-6 py-2">
          <span className="mr-3 text-[18px] font-bold tracking-[-0.02em]">FINAI. <span className="text-[14px] font-medium text-muted">Back office</span></span>
          {nav.map(([href, label]) => <Link key={href} href={href} className="text-[14px] text-ink-2">{label}</Link>)}
          <span className="ml-auto text-[13px] text-muted">{me.email} · {me.role}</span>
          <form action={signOut}><button type="submit" className="cursor-pointer text-[13px] text-link">Sign out</button></form>
        </nav>
      </header>
      <main id="content" className="mx-auto max-w-[1680px] px-6 pt-8 pb-20">{children}</main>
    </div>
  );
}

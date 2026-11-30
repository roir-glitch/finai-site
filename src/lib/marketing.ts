import "server-only";
import { createAdminClient } from "./supabase/admin";

export interface Segment {
  courseId?: string;     // bought this course
  bundleId?: string;     // bought this bundle
  affiliateId?: string;  // came through this partner
  noPurchaseSince?: number; // days without an approved purchase
}

/** Customers who opted in, are not unsubscribed, and match the segment. */
export async function segmentRecipients(seg: Segment): Promise<string[]> {
  const db = createAdminClient();
  const [{ data: people }, { data: unsubs }, { data: orders }] = await Promise.all([
    db.from("profiles").select("id, email").eq("role", "customer").eq("status", "active").eq("marketing_consent", true),
    db.from("unsubscribes").select("email"),
    db.from("orders").select("customer_id, bundle_id, course_ids, affiliate_id, created_at").eq("status", "approved"),
  ]);
  const blocked = new Set((unsubs ?? []).map((u) => u.email.toLowerCase()));
  const since = seg.noPurchaseSince ? Date.now() - seg.noPurchaseSince * 864e5 : null;
  return (people ?? [])
    .filter((p) => !blocked.has(p.email.toLowerCase()))
    .filter((p) => {
      const mine = (orders ?? []).filter((o) => o.customer_id === p.id);
      if (seg.courseId && !mine.some((o) => (o.course_ids as string[]).includes(seg.courseId!))) return false;
      if (seg.bundleId && !mine.some((o) => o.bundle_id === seg.bundleId)) return false;
      if (seg.affiliateId && !mine.some((o) => o.affiliate_id === seg.affiliateId)) return false;
      if (since && mine.some((o) => new Date(o.created_at).getTime() > since)) return false;
      return true;
    })
    .map((p) => p.email);
}

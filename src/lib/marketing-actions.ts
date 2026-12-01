"use server";
import { revalidatePath } from "next/cache";
import { audit } from "./audit";
import { requireStaff } from "./auth";
import { sendEmail } from "./email";
import { segmentRecipients, type Segment } from "./marketing";
import { createAdminClient } from "./supabase/admin";
import { unsubscribeUrl } from "./unsubscribe";

export type MarketingState = { ok?: boolean; error?: string; message?: string } | null;

function readSegment(f: FormData): Segment {
  const v = (k: string) => String(f.get(k) ?? "").trim() || undefined;
  const days = Number(f.get("noPurchaseSince") ?? 0);
  return { courseId: v("courseId"), bundleId: v("bundleId"), affiliateId: v("affiliateId"), noPurchaseSince: days > 0 ? days : undefined };
}

export async function sendCampaign(_: MarketingState, f: FormData): Promise<MarketingState> {
  const me = await requireStaff({ admin: true });
  const subject = String(f.get("subject") ?? "").trim();
  const body = String(f.get("body") ?? "").trim();
  if (!subject || !body) return { error: "Subject and message are required." };
  const segment = readSegment(f);
  const recipients = await segmentRecipients(segment);
  if (f.get("preview") === "1") return { ok: true, message: `${recipients.length} recipients match this segment.` };
  if (recipients.length === 0) return { error: "No recipients match this segment." };
  for (const to of recipients) {
    const unsub = unsubscribeUrl(to);
    await sendEmail(to, "marketing", subject, `${body}\n\n—\nYou receive this because you agreed to hear from FINAI. Unsubscribe: ${unsub}`, { unsubscribeUrl: unsub });
  }
  const { data } = await createAdminClient()
    .from("marketing_campaigns")
    .insert({ subject, body, segment, recipients: recipients.length, sent_by: me.id })
    .select("id")
    .single();
  await audit(me, "marketing.send", { type: "campaign", id: data?.id }, null, { subject, recipients: recipients.length, segment });
  revalidatePath("/admin/marketing/");
  return { ok: true, message: `Sent to ${recipients.length} recipients.` };
}

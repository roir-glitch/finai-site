"use server";
import { revalidatePath } from "next/cache";
import { audit } from "./audit";
import { requireStaff } from "./auth";
import { findOrCreateUser, grantCourses } from "./fulfillment";
import { planImport, type ImportRow } from "./customer-import";
import { createAdminClient } from "./supabase/admin";

export type CustomerImportState = { error?: string; rows?: ImportRow[]; done?: boolean; message?: string } | null;

export async function importCustomers(_: CustomerImportState, f: FormData): Promise<CustomerImportState> {
  const me = await requireStaff({ admin: true });
  const file = f.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a CSV file." };
  if (file.size > 5 * 1024 * 1024) return { error: "The file is larger than 5 MB." };
  const db = createAdminClient();
  const { data: courses } = await db.from("courses").select("id, title");
  const plan = planImport(await file.text(), courses ?? []);
  if (plan.error) return { error: plan.error };
  if (f.get("mode") !== "grant") return { rows: plan.rows, message: `Preview: ${plan.rows.length} customers. Nothing was changed.` };

  let granted = 0;
  for (const r of plan.rows) {
    if (!r.courseIds.length) continue;
    const id = await findOrCreateUser(r.email);
    await grantCourses(id, r.courseIds, null, me.id, "Imported from the WordPress site");
    granted++;
  }
  await audit(me, "customers.import", { type: "import" }, null, { customers: plan.rows.length, granted });
  revalidatePath("/admin/customers/");
  return { rows: plan.rows, done: true, message: `Access granted to ${granted} customers. No email was sent.` };
}

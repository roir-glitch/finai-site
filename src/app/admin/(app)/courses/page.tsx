import { requireStaff } from "@/lib/auth";
import { ActionForm } from "@/components/admin/ActionForm";
import { PageTitle, inputCls } from "@/components/admin/ui";
import { updateCourse } from "@/lib/admin-actions";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function Courses() {
  await requireStaff();
  const db = createAdminClient();
  const [{ data: courses }, { data: lessons }] = await Promise.all([
    db.from("courses").select("id, title, level, price_cents, regular_price_cents, active, kind, categories(name)").order("kind").order("sort"),
    db.from("lessons").select("course_id, video_path"),
  ]);
  const count = (id: string) => (lessons ?? []).filter((l) => l.course_id === id);
  return (
    <>
      <PageTitle title="Courses." sub="Prices in USD. Full courses are sold in bundles; mini courses are sold one at a time at their own price. Lessons are loaded from the reviewed content." />
      <div className="flex flex-col gap-3">
        {(courses ?? []).map((c) => {
          const ls = count(c.id);
          return (
            <div key={c.id} className="rounded-[16px] bg-surface p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-[16px] font-semibold">{c.title}{c.kind === "mini" && <span className="ml-2 rounded-full bg-surface-2 px-2 py-0.5 text-[12px] font-semibold text-muted">Mini</span>}</p>
                <p className="text-[13px] text-muted">{(c.categories as unknown as { name: string } | null)?.name} · {c.level} · {ls.length} lessons · {ls.filter((l) => l.video_path).length} videos</p>
              </div>
              <ActionForm action={updateCourse} className="mt-3">
                <input type="hidden" name="id" value={c.id} />
                <div className="flex flex-wrap items-center gap-4 text-[13px]">
                  <label className="flex items-center gap-2">Price $<input name="price" defaultValue={(c.price_cents / 100).toFixed(2)} className={`${inputCls} w-28`} /></label>
                  <label className="flex items-center gap-2">Was $<input name="regular" defaultValue={(c.regular_price_cents / 100).toFixed(2)} className={`${inputCls} w-28`} /></label>
                  <label className="flex items-center gap-2"><input type="checkbox" name="active" defaultChecked={c.active} />On sale</label>
                </div>
              </ActionForm>
            </div>
          );
        })}
      </div>
    </>
  );
}

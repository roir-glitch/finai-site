import type { LegalPage } from "@/content/pages";
import { company } from "@/content/site";
import { Icon } from "./Icon";

/** Turns the support e-mail address inside copy into a mailto link; text is otherwise unchanged. */
function linkEmail(text: string) {
  const parts = text.split(company.email);
  return parts.map((part, i) => (
    <span key={i}>
      {part}
      {i < parts.length - 1 && <a href={`mailto:${company.email}`}>{company.email}</a>}
    </span>
  ));
}

export function LegalPageView({ page }: { page: LegalPage }) {
  return (
    <article className="mx-auto max-w-[760px] px-6 pt-20">
      <p className="eyebrow">Legal</p>
      <h1 className="h-section mt-2">{page.title}</h1>
      <p className="mt-4 text-[15px] text-muted">{page.updated}</p>

      {page.intro && (
        <div className="mt-10 rounded-[24px] bg-surface-2 p-8 text-center">
          <Icon name="shield" size={36} color="var(--color-ink)" strokeWidth={1.6} className="mx-auto" />
          <p className="mt-4 text-[24px] font-bold tracking-[-0.02em]">{page.intro.title}</p>
          <p className="mt-2 text-[17px] text-muted">{page.intro.text}</p>
        </div>
      )}

      <div className="mt-12 flex flex-col gap-10">
        {page.sections.map((s) => (
          <section key={s.heading}>
            <h2 className="text-[24px] font-semibold tracking-[-0.01em]">{s.heading}</h2>
            {s.paragraphs?.map((p) => (
              <p key={p} className="mt-3 text-[17px] leading-[1.6] text-ink-2">
                {linkEmail(p)}
              </p>
            ))}
            {s.list && (
              <ul className="mt-3 flex list-disc flex-col gap-2 pl-6 text-[17px] leading-[1.6] text-ink-2">
                {s.list.map((li) => (
                  <li key={li}>{li}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </article>
  );
}

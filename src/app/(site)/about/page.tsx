import type { Metadata } from "next";
import Link from "next/link";
import { Icon, type IconName } from "@/components/Icon";
import { aboutCopy as copy } from "@/content/pages";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <>
      <section className="mx-auto max-w-[980px] px-6 pt-20 pb-20 text-center">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1 className="h-hero mt-2">{copy.title}</h1>
        <p className="lead mx-auto mt-6 max-w-[720px]">{copy.lead}</p>
      </section>

      <section aria-label="Our values" className="bg-surface px-6 py-24">
        <div className="mx-auto grid max-w-[1072px] grid-cols-[repeat(auto-fit,minmax(min(240px,100%),1fr))] gap-5">
          {copy.values.map((v) => (
            <div key={v.title} className="rounded-[20px] bg-surface-2 p-8">
              <Icon name={v.icon as IconName} />
              <h2 className="mt-5 mb-2 text-[21px] font-semibold tracking-[-0.01em]">{v.title}</h2>
              <p className="text-[15px] leading-normal text-muted">{v.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="audience" className="mx-auto max-w-[1120px] px-6 pt-28">
        <p className="eyebrow">{copy.audience.eyebrow}</p>
        <h2 id="audience" className="h-section mt-2">
          {copy.audience.title}
        </h2>
        <ul className="mt-12 grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-5">
          {copy.audience.items.map((a) => (
            <li key={a.title} className="rounded-[20px] bg-surface p-7 shadow-[var(--shadow-card)]">
              <h3 className="text-[19px] font-semibold tracking-[-0.01em]">{a.title}</h3>
              <p className="mt-2 text-[15px] leading-normal text-muted">{a.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="begin" className="mx-auto max-w-[1120px] px-6 pt-28 text-center">
        <h2 id="begin" className="h-section">
          {copy.cta.title}
        </h2>
        <p className="lead mt-4">{copy.cta.text}</p>
        <Link href="/courses/" className="btn btn-primary btn-lg mt-8">
          {copy.cta.button}
        </Link>
      </section>
    </>
  );
}

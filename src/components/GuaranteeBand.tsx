import { company, guaranteeBand } from "@/content/site";
import { Icon } from "./Icon";

export function GuaranteeBand() {
  return (
    <section aria-labelledby="guarantee-band" className="mx-auto max-w-[1120px] px-6 py-28">
      <div className="rounded-[28px] bg-surface-2 px-8 py-[72px] text-center">
        <Icon name="shield" size={40} color="var(--color-ink)" strokeWidth={1.6} className="mx-auto" />
        <h2
          id="guarantee-band"
          className="mt-5 text-[clamp(30px,4vw,44px)] leading-[1.1] font-bold tracking-[-0.025em]"
        >
          {guaranteeBand.title}
        </h2>
        <p className="mt-4 text-[19px] text-muted">{guaranteeBand.text}</p>
        <a href={`mailto:${company.email}`} className="btn btn-dark btn-lg mt-8">
          {guaranteeBand.cta}
        </a>
      </div>
    </section>
  );
}

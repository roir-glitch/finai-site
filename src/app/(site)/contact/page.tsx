import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";
import { Icon } from "@/components/Icon";
import { contactCopy as copy } from "@/content/pages";
import { company } from "@/content/site";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <>
      <section className="mx-auto max-w-[980px] px-6 pt-20 text-center">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1 className="h-hero mt-2">{copy.title}</h1>
        <p className="lead mx-auto mt-6 max-w-[680px]">{copy.lead}</p>
      </section>

      <section aria-label="Contact details and form" className="mx-auto max-w-[1120px] px-6 pt-16">
        <div className="grid gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
          <div className="flex flex-col gap-5">
            <div className="rounded-[20px] bg-surface-2 p-7">
              <Icon name="mail" />
              <h2 className="mt-4 text-[15px] font-semibold text-muted">{copy.emailLabel}</h2>
              <a href={`mailto:${company.email}`} className="mt-1 inline-flex min-h-11 items-center text-[17px] break-all">
                {company.email}
              </a>
            </div>
            <div className="rounded-[20px] bg-surface-2 p-7">
              <Icon name="pin" />
              <h2 className="mt-4 text-[15px] font-semibold text-muted">{copy.addressLabel}</h2>
              <address className="mt-1 text-[17px] not-italic">
                {company.addressLine1}
                <br />
                {company.addressLine2}
              </address>
            </div>
          </div>
          <div className="rounded-[24px] bg-surface p-7 shadow-[var(--shadow-card)] sm:p-10">
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  );
}

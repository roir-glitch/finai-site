"use server";
import { company } from "@/content/site";
import { sendEmail } from "./email";

// Contact form → support@finaisolutions.co (Afik, 2026-12-02), sent through Resend with
// the visitor's address as Reply-To. A hidden "website" field catches simple bots.

export type ContactState = { ok?: true; error?: string } | null;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function sendContactMessage(_: ContactState, f: FormData): Promise<ContactState> {
  const get = (k: string, max: number) => String(f.get(k) ?? "").trim().slice(0, max);
  if (get("website", 200)) return { ok: true }; // bot: pretend success, send nothing
  const name = get("name", 120);
  const email = get("email", 200);
  const subject = get("subject", 200);
  const message = get("message", 5000);
  if (!name || !subject || !message || !EMAIL.test(email)) return { error: "Please fill in every field with a valid email address." };
  await sendEmail(
    company.email,
    "contact",
    `Contact form: ${subject}`,
    `From: ${name} <${email}>\nSubject: ${subject}\n\n${message}`,
    { replyTo: email },
  );
  return { ok: true };
}

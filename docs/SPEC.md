# FINAI site – Product spec

Source of truth for every build session. If something here conflicts with a later instruction from the owner (Afik), the owner wins: update this file in the same commit.

## 1. Goal and scope

Rebuild the FINAI SOLUTIONS courses site in code, without WordPress.

- Today: WordPress + Elementor + WooCommerce on `finaisolutions.co` and `pay.finaisolutions.co`.
- Same URLs, same content. Content mismatches on the current site are accepted as they are.
- Top business goal: the highest possible card approval rate.
- Four parts: public site with purchase, affiliate panel, customer area, back office.
- Payments: AUTHORIZE = Authorize.Net, USD only, card-not-present 2D.

## 2. Courses and bundles

> **Owner decisions 2026-11-29:** each course becomes a **video course: 50 lessons × ~4 minutes, English, with a 4-question comprehension quiz after every lesson**. It replaces the eBook. Content is written by AI writer agents and checked by a separate AI reviewer agent before import. Videos are produced later from the reviewed scripts and slides. **Bundles: the customer picks the courses** (3 / 5 / 7 / 15) at checkout. Until videos exist, product pages keep the current eBook copy (we do not advertise video that is not there yet).


- 16 courses, sold as eBooks, 8 categories, 3 levels (Beginner / Intermediate / Advanced). Extract the exact list, copy, prices and images from the live site (see §10). Product URL pattern: `/product/<slug>/`.
- The admin must be able to add courses, categories and new fields/topics from the back office, with no code change.
- Bundles for sale (payment links and site), seed exactly:

| Code | Courses | Price (USD) |
| --- | --- | --- |
| B3 | 3 | 250 |
| B5 | 5 | 400 |
| B7 | 7 | 1,000 |
| B15 | 15 | 1,500 |

- The customer chooses exactly N distinct active courses for a bundle at checkout; the server validates the choice and the price.
- The public Pricing page reproduces the current site exactly (Starter $250 / Professional $400 / Enterprise $1,000, as shown live). Owner confirmed the mismatch with the four bundles is acceptable.

## 3. Purchase and checkout

Two ways to pay:
1. Regular purchase on the site (single course or bundle), same as today.
2. Payment link `/pay/<token>` on THIS site's domain (never the payment-links system's domain), created by an affiliate or an admin, for a bundle or course they are allowed to sell. Token is random and unguessable; links can expire.

Checkout:
- Authorize.Net Accept Hosted (embedded iframe or redirect). Card number, CVV and expiry never touch our servers, logs or database (PCI SAQ A).
- Customer fills all their own details: full name, email, phone, full billing address (country, state for US/CA, city, ZIP), card.
- Send full billing address, email, phone, customer IP and our invoice number on every transaction (AVS/CVV match → approval rate).
- Lock the pay button after one click; idempotency key per order; retry after decline with a per-order retry limit; clear generic decline message.
- Confirm results server-side only, from the Authorize.Net webhook verified with the signature key. Never trust the browser redirect alone.
- Required terms checkbox (Terms, Privacy, Refund Policy) stored with time and IP. Optional marketing-consent checkbox, unchecked by default.
- Policies carry over as they are, including the 180-day money-back guarantee.

## 4. After an approved payment (fulfillment)

One idempotent job (one transaction can never create two orders, invoices or entitlements):
1. Create or find the customer account.
2. Grant entitlements for the course, or every course in the bundle.
3. Generate a PDF invoice for the amount paid and email it through Resend. Company name and address as shown on the live site; any other business detail not found on the site → `docs/OPEN-ITEMS.md`.
4. Email the customer a sign-in link to their personal area.
5. Attribute the order to the affiliate if it came from their link.

Payment-links system integration: `POST /api/product-signal`, HMAC-signed with `PRODUCT_SIGNAL_SECRET`. The company's separate payment-links system calls it when an AUTHORIZE payment it processed is approved; this site runs the same fulfillment job. The exact field names come from that system's `docs/PRODUCT-SITE-SIGNAL.md` — ask the owner for it before finalizing fields.

## 5. Customer area (`/account`)

- Course player: modules and lessons, progress per course, lesson page with video (when produced), key-point slides, full lesson text, and the end-of-lesson quiz. Quizzes are graded on the server; answers are never sent to the browser before submitting.
- Lesson content is readable only with an active entitlement (RLS). Course content never goes into this public repo; it is imported in the back office (`/admin/content/`).

- Sign-in by email magic link (Supabase Auth). Account is created automatically after an approved payment.
- My courses: every purchased course (single or from a bundle), read online + download via short-lived signed URLs only.
- Purchases & invoices: history and invoice PDFs.
- Profile; support / refund request form.
- A customer sees only their own data.

## 6. Affiliate panel (`/partners`, separate sign-in page)

- Affiliates bring their own customers and send them payment links.
- Create links only for the offer types the admin allowed them (bundle codes and/or single courses). Copy/share buttons.
- See only orders that came through their own links, with exactly these fields: date, amount, status, card last 4, customer email, customer phone.
- No export of any kind: no CSV/Excel, no print view of the table, no API that returns bulk data.
- No commission calculation (commission is an external, revenue-based contract). Show revenue totals by period.

## 7. Back office (`/admin`, separate sign-in, 2FA required)

- Affiliates: create, suspend, set allowed offer types, revenue per affiliate per period.
- Customers & fulfillment: search, orders and entitlements, grant/revoke access manually, resend invoice and access email.
- Orders: filter by date, status, affiliate, source (site / payment link / payment-links system); refund or chargeback revokes access.
- Courses, categories, bundles: add/edit, upload course files to a private Storage bucket, set bundle contents, prices, active flag.
- Staff users with per-user permissions. Every sensitive action written to `audit_log`.
- Email: edit notification templates, view the send log, resend.

## 8. Email

Email goes through Resend (Afik's decision, 2026-12-01). Preferably separate sending subdomains for transactional and marketing mail, so marketing reputation never affects transactional mail (see OPEN-ITEMS #5).

Notifications (transactional):

| Email | To | When |
| --- | --- | --- |
| Purchase confirmation + invoice | Customer | Approved payment |
| Access to personal area | Customer | Approved payment |
| Sign-in link | Customer, affiliate, staff | On request |
| Refund confirmation | Customer | When Shopify, Wix, Dodo or Authorize.Net reports that the money went back; never for a status set by hand (Afik, 2026-12-28) |
| Failed payment + retry link | Customer | After decline |
| New transaction from your link | Affiliate | Approved payment |
| Admin alerts | Admin | Refund, chargeback, failed product signal, new affiliate |

Every email is logged and can be resent from the back office.

Marketing:
- List = customers who opted in (consent stored with date and source).
- Segments: course bought, bundle, country, referring affiliate, buyer / non-buyer.
- One-off campaigns and automated sequences (welcome, upsell to a larger bundle).
- One-click unsubscribe in every marketing email (List-Unsubscribe header). Unsubscribed people never get marketing, still get notifications.
- Stats per campaign: sent, opened, clicked, unsubscribed, purchases.
- Affiliates have no access to marketing lists.
- Marketing provider not finally chosen: build behind a provider adapter; default Resend (Afik's decision, 2026-12-01).

## 9. Data model (Supabase, RLS on every table, deny by default)

`courses`, `categories`, `bundles`, `lessons`, `lesson_progress`, `profiles` (customers, partners and staff, with `role`), `orders`, `entitlements`, `invoices`, `affiliates`, `payment_links`, `staff`, `audit_log`, `email_log`, `marketing_lists`, `marketing_campaigns`, `marketing_events`, `unsubscribes`.

- `orders.source`: `site | payment_link | payment_links_system`; `orders.status`: `pending | approved | declined | refunded | chargeback`.
- Never store card number, CVV or expiry. Store only card last 4 and brand.
- Tests must run queries as each role and prove nobody sees another party's data.

## 10. Content source

Live site, read-only: `https://finaisolutions.co` and every page linked from it (Home, Courses, all `/product/<slug>/` pages, Pricing, About, Contact, Terms & Conditions, Privacy Policy, Refund Policy). Copy text exactly. Keep the same URL paths; add 301 redirects for WooCommerce URLs that change (`/cart`, `/checkout`, `/my-account`).

Do NOT copy the testimonials section until the owner confirms they are from real customers.

## 11. Stack and infrastructure

| Part | Choice | Note |
| --- | --- | --- |
| Repo | `roir-glitch/finai-site` | PUBLIC — never commit secrets |
| App | Next.js 15 App Router, TypeScript strict, Tailwind, pnpm | |
| DB / Auth / Storage | Supabase org FINAI, project `finai-site` | EU region (most traffic is from Europe) |
| Hosting | Vercel, Hobby plan | Testing only; Hobby forbids commercial use → Pro before go-live |
| Payments | Authorize.Net Accept Hosted | USD, 2D |
| Email | Resend (REST API for site mail, SMTP for Supabase login mail) | |
| Tests | Vitest + Playwright | |

## 12. Design

See `docs/DESIGN.md` and the reference markup in `design/reference/`. Load the `apple-design` skill from `github.com/emilkowalski/skills` before writing UI.

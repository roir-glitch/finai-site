# Go-live checklist

Status 2026-12-02 (evening). Sandbox payment flow works end to end: payment → webhook and direct
reconciliation → access → emails (Resend). Narration for all 800 lessons uploaded; video-style player.
Done today: A1 (copy describes the video courses, approved), A2 (4 bundles, prices editable in Back office).

## A. Decisions and details from Afik (block go-live)
1. Site copy still sells eBooks; customers get 50-lesson narrated video courses (OPEN-ITEMS #21, #16). Copy, pricing page, product pages and the Terms / Refund policy must describe what is actually delivered.
2. Pricing: what Enterprise sells (#20); Home vs /pricing/ contents differ (#14).
3. Testimonials (#3) and Home stats incl. "98% Success Rate" (#17): confirm they are true, or remove.
4. Existing WordPress customers (#4): when WordPress goes off they lose access unless migrated.
5. Invoice legal details (#10) and contact-form destination (#15).

## B. Accounts and settings (Afik / Roi)
6. Vercel Pro (#11) – Hobby forbids commercial use.
7. Repo private (#23, Roi).
8. Content in the DB: all 16 courses imported (Back office › Content) and all 800 narrations uploaded (Back office › Narration). Check counts.
9. 0004_marketing.sql run (#27) – Back office › Marketing opens without error.

## C. Build work (Claude, no input needed)
10. RLS tests proving each role sees only its own data (CLAUDE.md hard rule) – not written yet.
11. End-to-end tests (Playwright) for checkout → access → lesson → quiz → invoice.
12. Copy changes for A1–A3 once decided.

## D. Go-live day (in this order)
13. Authorize.Net LIVE account: create the same webhook (URL on the real domain, 4 payment events, Active); make sure the Transaction Details API is enabled.
14. Live API Login ID / Transaction Key / Signature Key into Vercel; AUTHORIZENET_ENV=production. Note: a new Transaction Key in the live account affects the current WordPress checkout – do this at the cutover moment.
15. Domain: DNS change by whoever manages finaisolutions.co (not Claude). Then APP_URL, Supabase Site URL + redirect URLs, Authorize.Net webhook URL → real domain.
16. Remove the site password (SITE_PASSWORD) and noindex; robots/sitemap on.
17. One real low-value purchase and refund to verify live.
18. Decide whether Authorize.Net's own customer receipt email stays on (customers also get FINAI's emails).

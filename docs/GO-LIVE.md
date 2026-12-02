# Go-live checklist

Status 2026-12-02 (evening). Afik approved go-live. All code-side items are done:
copy and pricing (4 bundles, editable prices), contact form → support@, company number on
invoices, Home stats removed, old-customer import tool, go-live switch (SITE_PUBLIC=1:
no password, indexed, robots + sitemap). Sandbox payments, webhook, reconciliation,
emails and lesson player tested.

## Afik's steps, in order

1. WordPress: export the WooCommerce orders CSV (before WordPress is switched off).
2. Vercel: upgrade to Pro (Hobby forbids commercial use).
3. Authorize.Net LIVE account: webhook to https://finaisolutions.co/api/authnet/webhook/
   (authcapture.created, capture.created, refund.created, void.created; Active);
   API Login ID, a new Transaction Key and a Signature Key. A new Transaction Key stops the
   WordPress checkout, so this is the cutover moment.
4. Vercel › finai-site › Environment Variables (Production): the three live AUTHORIZENET_*
   values, AUTHORIZENET_ENV=production, APP_URL=https://finaisolutions.co, SITE_PUBLIC=1.
5. Vercel › Domains: add finaisolutions.co, www.finaisolutions.co, pay.finaisolutions.co;
   then in GoDaddy change only the records Vercel shows (never MX or other mail records).
6. Supabase › Authentication › URL Configuration: Site URL https://finaisolutions.co,
   Redirect URLs https://finaisolutions.co/** and https://pay.finaisolutions.co/**.
7. Vercel: Redeploy.
8. Back office › Import: upload the CSV from step 1, Preview, then Grant access.
9. One real purchase, then refund it in Authorize.Net; check the order turns refunded.
10. Roi: make the GitHub repo private.

## After launch (Claude)
- RLS tests proving each role sees only its own data (CLAUDE.md hard rule) – not written yet.
- End-to-end tests (Playwright) for checkout → access → lesson → quiz → invoice.

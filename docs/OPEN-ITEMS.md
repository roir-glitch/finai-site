# Open items

Things the build needs but that are not decided or not verified. Add to this list; never guess an answer.

| # | Item | Owner | Status |
| --- | --- | --- | --- |
| 1 | Which courses belong to each bundle | Afik | Closed 2026-11-29 – customer picks |
| 2 | Course content | Afik | Closed 2026-11-29 – new video courses written by AI agents, reviewed by AI reviewer |
| 3 | Are the testimonials on the live site from real customers? | Afik | Done 2026-12-02: testimonials stay off (Afik) |
| 4 | Migrate existing WooCommerce customers and their access? | Afik | Not needed (Afik, 2026-12-02); Import tool kept |
| 5 | Email provider: Resend (decided 2026-12-01). Still open: one sending subdomain or a separate one for marketing | Afik | Open |
| 6 | Authorize.Net sandbox keys, then live account | Afik | Sandbox done 2026-12-01 (payment, webhook, reconciliation tested). Live keys: on go-live day |
| 7 | Resend account, API key, verified sending domain (DNS records added by whoever manages finaisolutions.co) | Afik | Done 2026-12-01 – mail.finaisolutions.co verified |
| 8 | Supabase keys for project `finai-site` | Afik | Done |
| 9 | Payment-links system signal spec (`docs/PRODUCT-SITE-SIGNAL.md` in that project) | Afik | Open |
| 10 | Invoice business details beyond name and address shown on the live site | Afik | Done 2026-12-02: Company No. 41-4504676 + address on invoices |
| 11 | Vercel Pro before go-live (Hobby forbids commercial use) | Afik | Afik, 2026-12-03: launch on Hobby, upgrade later |
| 12 | Course cover images: the live site has none (WooCommerce placeholder only). Using the category colour tiles from DESIGN.md until real covers exist. Send covers if wanted. | Afik | Open |
| 13 | The live product feed has a 4th plan "Starter" at $1.00 (slug `starter-1`) that no page shows. Looks like a test product; not copied. Confirm it can be ignored. | Afik | Open |
| 14 | Live Home pricing section and live /pricing/ page list different contents (Professional: "8" vs "5 Advanced AI eBooks"; Enterprise: "All 16+" vs "All 8 AI eBooks"). Reproduced as-is (SPEC §1). Say if you want them aligned. | Afik | Done 2026-12-02: Home and /pricing/ show the same 4 bundles |
| 15 | Contact form: where should messages go (address, and is Resend OK for it)? In milestone 1 the form shows a "not connected yet" note. | Afik | Done 2026-12-02: contact form sends to support@finaisolutions.co via Resend (Reply-To = visitor) |
| 16 | Product pages: the "Content Breakdown" (5 modules, same lessons/minutes) and "What You'll Master" lists are identical on all 16 live pages, so they look like template text. Copied as-is. Confirm, or send real per-course outlines. | Afik | Done 2026-12-02: product pages show each course's real outline (course-outlines.ts) |
| 17 | Home stats (12+ domains, 50+ projects, 2,400+ pages, 98% success rate) copied from the live site. Confirm they are accurate, especially "98% Success Rate". | Afik | Done 2026-12-02: stats removed from Home (Afik) |
| 18 | The live Home "View All" link goes to /products/, which is a 404 there. New site links to /courses/ and redirects /products/ to /courses/. | – | Done (info) |
| 19 | Colours for 4 categories not in DESIGN.md (AI Creativity, AI Ethics, Data Science, Machine Learning) picked from the same family; contrast checked by a unit test. | Afik | Open – approve or change |
| 20 | Pricing page: Enterprise plan ($1,000, "All 16+ eBooks") has no matching bundle (B7 = 7 courses for $1,000; B15 = 15 for $1,500). Starter → B3 and Professional → B5 match by price. What should Enterprise sell? | Afik | Done 2026-12-02: Enterprise = 7 courses; 4 bundles by course count |
| 21 | Pricing page and product pages still describe eBooks (pages). Switch copy to "50 video lessons" when videos are produced. | Afik | Done 2026-12-02: pricing, product pages, cards and Home describe the narrated video courses (approved wording) |
| 22 | Video production service (TTS voice or avatar) and video hosting | Afik | Narration done (Kokoro TTS, 800 MP3); slides player built |
| 23 | Make the GitHub repo private (owner: roir-glitch) | Roi | Open – recommended before payments go live |
| 24 | Invoice PDF | Build | Done 2026-11-30 – /invoices/<number> (owner or staff) |
| 25 | Real email sending – Resend code is ready; sends start once RESEND_API_KEY + EMAIL_FROM are set in Vercel. Supabase login mail needs Resend SMTP in Supabase | Afik | Done 2026-12-02 – site mail + Supabase login mail via Resend |
| 26 | /api/product-signal (payment-links system) – needs that system's signal spec | Afik | Open |
| 27 | Run supabase/migrations/0004_marketing.sql (campaigns + unsubscribes) | Afik | Open |
| 28 | Marketing open/click stats need a real email service with tracking | Afik | Open |
| 29 | Decided 2026-12-02 (Afik): "was" prices and -20% label as on the live site; support levels exactly as live (Email / Priority / Dedicated); 180-day guarantee; lifetime access; no consultation; nothing added beyond what was asked. Team licence: removed (Afik, 2026-12-02) | Afik | Done |
| 30 | Run supabase/migrations/0005_bundle_discount.sql (price before discount + discount % per bundle, editable in Back office › Bundles; decided 2026-12-03) | Afik | Done |
| 31 | Went live 2026-12-03 on Vercel Hobby: finaisolutions.co + pay + www (308 to apex), live Authorize.Net keys, webhook Active. Verified with a real $250 purchase: webhook signature OK, order fulfilled, void picked up as refunded. Old Transaction/Signature keys still valid; disable them in Authorize.Net once nothing else uses them | Afik | Done |
| 32 | Run supabase/migrations/0006_link_courses.sql (customer service picks the exact courses on a payment link; decided 2026-12-04) | Afik | Done |
| 33 | Run supabase/migrations/0007_decline_reason.sql (decline reason in Orders; decided 2026-12-06) | Afik | Done |
| 34 | Shopify flow (other currencies, decided 2026-12-06): open the store (currency USD, Shopify Payments, Markets currencies), create a Dev Dashboard app (scopes write_draft_orders, read_draft_orders, read_orders, read_merchant_managed_fulfillment_orders, write_merchant_managed_fulfillment_orders (auto-fulfil paid orders, Afik 2026-12-07); protected customer data), add SHOPIFY_STORE_DOMAIN / SHOPIFY_CLIENT_ID / SHOPIFY_CLIENT_SECRET in Vercel, run supabase/migrations/0008_shopify.sql, press Back office › Shopify › Connect payment webhooks, set prices per currency in Bundles | Afik | Open |
| 35 | Wix flow (decided 2026-12-29, Wix as the site's processor; same switch / per-link / per-partner setup as Shopify): open a Wix account + site for FINAI SOLUTIONS LLC with Wix Payments (site currency USD, multi-currency on if wanted – Wix converts, so the fixed EUR/GBP/CAD/AUD bundle prices do not apply to Wix), create an API key (Wix account › API Keys: eCommerce incl. admin permissions, Orders, Carts V2), add WIX_API_KEY and WIX_SITE_ID in Vercel, run supabase/migrations/0013_wix_dodo.sql, then Back office › Processors › Wix. To verify with the first real payment: the Wix checkout page opens for a cart our server created (if not, the cart may need an open-access owner), the customer comes back to /checkout/paid/<ref>/ (else Wix's own thank-you page – the order is still fulfilled from Orders / the check button), and the paid order is found by its cart ID. Refunds and chargebacks done in Wix show on the next check (no webhook without a Wix app) | Afik | Open |
| 36 | Dodo flow (decided 2026-12-30, same switch / per-link / per-partner setup as Shopify; Dodo approved live payments for finaisolutions.co and pay.finaisolutions.co on 2026-12-30): create a live API key in Dodo (Developer › API Keys, write access), add it in Vercel as DODO_API_KEY, redeploy, run supabase/migrations/0013_wix_dodo.sql, then Back office › Processors › Connect Dodo (creates the one pay-what-you-want USD product and the webhook /api/dodo/webhook/; tax is added on top for the customer, Afik 2026-12-30 – set off on the live product in the Dodo dashboard the same day). Dodo charges the USD price; with Adaptive Pricing on in Dodo the customer can pay in their own currency (Dodo converts), so the fixed EUR/GBP/CAD/AUD prices do not apply to Dodo. To verify with the first real payment: Dodo's page opens, the customer returns to /checkout/paid/<ref>/, the webhook arrives (Logs › dodo.webhook) | Afik | Open |

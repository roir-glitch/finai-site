# Setup – one-time steps (for Afik)

## 1. Database (Supabase, project `finai-site`)
1. Supabase → project `finai-site` → **SQL Editor** → New query.
2. Run `supabase/setup-1-schema.sql` (tables + security), then `supabase/setup-2-catalog.sql` (16 courses + 4 bundles), each in a new query tab. (`setup.sql` = both in one file.)
3. **Project Settings → API**: copy `Project URL`, `anon public` key and `service_role` key.
4. **Authentication → URL Configuration**: Site URL = the Vercel address; add `https://<vercel-address>/**` to Redirect URLs.

## 2. Vercel → project `finai-site` → Settings → Environment Variables
| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon public key |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role key (secret) |
| `APP_URL` | `https://<vercel-address>` |
| `AUTHORIZENET_API_LOGIN_ID` | from Authorize.Net |
| `AUTHORIZENET_TRANSACTION_KEY` | from Authorize.Net |
| `AUTHORIZENET_SIGNATURE_KEY` | from Authorize.Net |
| `AUTHORIZENET_ENV` | `sandbox` (later `production`) |
| `ADMIN_ALERT_EMAIL` | where admin alerts go |
Then **Deployments → … → Redeploy**.

## 3. First admin
1. Supabase → **Authentication → Users → Add user** → email + password, tick *Auto Confirm*.
2. SQL Editor: `update public.profiles set role = 'admin' where email = 'YOUR@EMAIL';`
3. Open `/admin/login/`, sign in, scan the QR code with an authenticator app, enter the code.

## 4. Authorize.Net (sandbox first: developer.authorize.net)
1. **Account → API Credentials & Keys**: API Login ID, Transaction Key, and a new **Signature Key**.
2. **Account → Webhooks → Add endpoint**: `https://<vercel-address>/api/authnet/webhook/`, events: `authcapture.created`, `capture.created`, `refund.created`, `void.created`. Active.

## 5. Course content
Back office → **Content** → upload the reviewed package `.json`.

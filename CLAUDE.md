# finai-site – rules for Claude Code

Read `docs/SPEC.md`, `docs/DESIGN.md` and `docs/OPEN-ITEMS.md` at the start of every session.

## Roles
- Afik (owner) decides. A planning assistant writes the prompts; you build.
- Afik is not a developer: report in plain Hebrew, short, no jargon.

## Hard rules
- This repo is PUBLIC. Never commit, print or log secrets. `.gitignore` covers `.env*` (except `.env.local.example`), `.vercel`, `*.pem`. Run a secret scan before every push; abort if anything is found.
- Never guess. Content, prices and business details come only from the live site or from Afik. Anything unknown goes into `docs/OPEN-ITEMS.md`. No invented text, testimonials, numbers or prices on the site.
- Never touch the DNS of finaisolutions.co, the live WordPress site, or any company server.
- Deploy only to Vercel preview/test URLs, with noindex, until Afik approves go-live.
- Card data never touches our servers (Authorize.Net Accept Hosted only).
- RLS on every table, deny by default; tests prove each role sees only its own data.
- Commit after each phase (Conventional Commits) and push to `main`.
- Do not create scheduled tasks or background jobs on Afik's machine.

## Stack
Next.js 15 App Router, TypeScript strict, Tailwind, pnpm, Supabase, Vercel, Authorize.Net, Resend (email; Afik's decision 2026-12-01), Vitest, Playwright.

## Report format (end of every task)
1. What was built (plain Hebrew).
2. How to see it (URL / command).
3. What passed, what is untested and why.
4. What you need from Afik — only what blocks the next step.

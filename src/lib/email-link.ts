// One-time sign-in links that we email ourselves (staff invites, partner invites, customer and
// partner sign-in). They open /auth/confirm/, where the token is used only when the person presses
// Continue, so mail scanners that open links in advance cannot use it up (2026-12-10, 2026-12-16).

export type LinkType = "recovery" | "magiclink";

export function isLinkType(t: string): t is LinkType {
  return t === "recovery" || t === "magiclink";
}

/** Where the person goes after the link works. Only paths on this site; staff links only to set-password. */
export function linkNext(type: LinkType, next: string): string {
  if (type === "recovery") return next === "/admin/set-password/" ? next : "/account/";
  const safe = next.startsWith("/") && !next.startsWith("//") && !next.includes("\\") && !next.startsWith("/admin/");
  return safe ? next : "/account/";
}

/** The sign-in page that explains a used or expired link, matching the area the link was for. */
export function linkFailPath(next: string): string {
  if (next.startsWith("/admin/")) return "/admin/login/?error=link";
  if (next.startsWith("/partners/")) return "/partners/login/?error=link";
  return "/account/login/?error=link";
}

export function confirmUrl(base: string, tokenHash: string, type: LinkType, next: string): string {
  return `${base}/auth/confirm/?token_hash=${encodeURIComponent(tokenHash)}&type=${type}&next=${encodeURIComponent(next)}`;
}

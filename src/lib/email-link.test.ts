import { describe, expect, it } from "vitest";
import { confirmUrl, linkFailPath, linkNext } from "./email-link";

describe("email links", () => {
  it("keeps staff links on set-password and everything else on this site", () => {
    expect(linkNext("recovery", "/admin/set-password/")).toBe("/admin/set-password/");
    expect(linkNext("recovery", "/partners/")).toBe("/account/");
    expect(linkNext("magiclink", "/partners/")).toBe("/partners/");
    expect(linkNext("magiclink", "/account/courses/x/")).toBe("/account/courses/x/");
    expect(linkNext("magiclink", "//evil.test/")).toBe("/account/");
    expect(linkNext("magiclink", "https://evil.test/")).toBe("/account/");
    expect(linkNext("magiclink", "/admin/orders/")).toBe("/account/");
  });

  it("sends a failed link back to the matching sign-in page", () => {
    expect(linkFailPath("/admin/set-password/")).toBe("/admin/login/?error=link");
    expect(linkFailPath("/partners/")).toBe("/partners/login/?error=link");
    expect(linkFailPath("/account/")).toBe("/account/login/?error=link");
  });

  it("builds the confirm URL", () => {
    expect(confirmUrl("https://x.test", "a+b", "magiclink", "/partners/")).toBe(
      "https://x.test/auth/confirm/?token_hash=a%2Bb&type=magiclink&next=%2Fpartners%2F",
    );
  });
});

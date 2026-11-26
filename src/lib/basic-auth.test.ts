import { describe, expect, it } from "vitest";
import { BASIC_AUTH_USER, isAuthorized, parseBasicAuth } from "./basic-auth";

const header = (user: string, pass: string) => `Basic ${btoa(`${user}:${pass}`)}`;

describe("basic auth", () => {
  it("parses user and password (password may contain colons)", () => {
    expect(parseBasicAuth(header("finai", "a:b:c"))).toEqual({ user: "finai", password: "a:b:c" });
    expect(parseBasicAuth(null)).toBeNull();
    expect(parseBasicAuth("Bearer xyz")).toBeNull();
    expect(parseBasicAuth("Basic !!!")).toBeNull();
  });

  it("accepts only the right user and password", async () => {
    expect(await isAuthorized(header(BASIC_AUTH_USER, "s3cret-test"), "s3cret-test")).toBe(true);
    expect(await isAuthorized(header(BASIC_AUTH_USER, "wrong"), "s3cret-test")).toBe(false);
    expect(await isAuthorized(header("admin", "s3cret-test"), "s3cret-test")).toBe(false);
    expect(await isAuthorized(null, "s3cret-test")).toBe(false);
  });

  it("fails closed when no password is configured", async () => {
    expect(await isAuthorized(header(BASIC_AUTH_USER, ""), undefined)).toBe(false);
    expect(await isAuthorized(header(BASIC_AUTH_USER, ""), "")).toBe(false);
  });
});

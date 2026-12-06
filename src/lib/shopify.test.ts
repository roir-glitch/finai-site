import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { refFromShopifyOrder, verifyShopifyWebhook } from "./shopify";

afterEach(() => vi.unstubAllEnvs());

describe("verifyShopifyWebhook", () => {
  it("accepts Shopify's base64 HMAC of the raw body and rejects anything else", () => {
    vi.stubEnv("SHOPIFY_CLIENT_SECRET", "test-secret");
    const body = '{"id":1}';
    const good = createHmac("sha256", "test-secret").update(body, "utf8").digest("base64");
    expect(verifyShopifyWebhook(body, good)).toBe(true);
    expect(verifyShopifyWebhook(body + " ", good)).toBe(false);
    expect(verifyShopifyWebhook(body, null)).toBe(false);
  });
});

describe("refFromShopifyOrder", () => {
  it("reads our order ref from the attribute, the note or a tag", () => {
    expect(refFromShopifyOrder({ note_attributes: [{ name: "finai_ref", value: "0F7E37C7228BBCF5" }] })).toBe("0F7E37C7228BBCF5");
    expect(refFromShopifyOrder({ note: "FINAI order 1D06E031470D26BC" })).toBe("1D06E031470D26BC");
    expect(refFromShopifyOrder({ tags: "finai, C290B84F205DD379" })).toBe("C290B84F205DD379");
    expect(refFromShopifyOrder({ note: "something else" })).toBeNull();
  });
});

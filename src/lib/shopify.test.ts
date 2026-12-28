import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { refFromShopifyOrder, refundSentMoney, shopifyPhone, verifyShopifyWebhook } from "./shopify";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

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

describe("shopifyPhone", () => {
  it("keeps full international numbers", () => {
    expect(shopifyPhone("+63 920 736 3505")).toBe("+639207363505");
    expect(shopifyPhone("+61 (0414) 081-201".replace("(0414)", "414"))).toBe("+61414081201");
  });
  it("drops numbers Shopify cannot parse", () => {
    expect(shopifyPhone("09207363505")).toBeNull();
    expect(shopifyPhone("+0414081201")).toBeNull();
    expect(shopifyPhone("14349960679")).toBeNull();
    expect(shopifyPhone(null)).toBeNull();
  });
});

describe("refundSentMoney", () => {
  const shopify = (nodes: { kind: string; status: string }[]) =>
    vi.stubGlobal("fetch", vi.fn(async (url: string) =>
      Response.json(url.includes("access_token") ? { access_token: "t", expires_in: 3600 } : { data: { order: { refunds: [{ transactions: { nodes } }] } } })));

  it("trusts a refund payment listed in the event", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("not needed"); }));
    expect(await refundSentMoney({ transactions: [{ kind: "refund", status: "success" }] }, "1")).toBe(true);
    expect(await refundSentMoney({ transactions: [{ kind: "refund", status: "pending" }] }, "1")).toBe(true);
  });
  it("asks Shopify when the event lists none", async () => {
    shopify([{ kind: "REFUND", status: "SUCCESS" }]);
    expect(await refundSentMoney({ transactions: [] }, "1")).toBe(true);
    shopify([{ kind: "REFUND", status: "FAILURE" }]);
    expect(await refundSentMoney({ transactions: [{ kind: "refund", status: "failure" }] }, "1")).toBe(false);
    shopify([]);
    expect(await refundSentMoney({}, "1")).toBe(false);
  });
  it("answers no when Shopify cannot be reached", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    expect(await refundSentMoney({ transactions: [] }, "1")).toBe(false);
  });
});

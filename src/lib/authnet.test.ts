import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { verifyWebhookSignature } from "./authnet";

const KEY = "A1B2C3D4E5F6";
const body = JSON.stringify({ eventType: "net.authorize.payment.authcapture.created", payload: { id: "123" } });
const sign = (b: string, k = KEY) => `sha512=${createHmac("sha512", k).update(b).digest("hex").toUpperCase()}`;

describe("verifyWebhookSignature", () => {
  afterEach(() => {
    delete process.env.AUTHORIZENET_SIGNATURE_KEY;
  });
  it("accepts a correct signature (any hex case)", () => {
    process.env.AUTHORIZENET_SIGNATURE_KEY = KEY;
    expect(verifyWebhookSignature(body, sign(body))).toBe(true);
    expect(verifyWebhookSignature(body, sign(body).toLowerCase())).toBe(true);
  });
  it("accepts a signature made with the hex key as bytes", () => {
    const hexKey = "00112233445566778899AABBCCDDEEFF";
    process.env.AUTHORIZENET_SIGNATURE_KEY = hexKey;
    const sig = `sha512=${createHmac("sha512", Buffer.from(hexKey, "hex")).update(body).digest("hex").toUpperCase()}`;
    expect(verifyWebhookSignature(body, sig)).toBe(true);
  });
  it("rejects a tampered body, wrong key, missing header or missing key", () => {
    process.env.AUTHORIZENET_SIGNATURE_KEY = KEY;
    expect(verifyWebhookSignature(body + " ", sign(body))).toBe(false);
    expect(verifyWebhookSignature(body, sign(body, "OTHER"))).toBe(false);
    expect(verifyWebhookSignature(body, null)).toBe(false);
    delete process.env.AUTHORIZENET_SIGNATURE_KEY;
    expect(verifyWebhookSignature(body, sign(body))).toBe(false);
  });
});

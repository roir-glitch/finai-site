import crypto from "node:crypto";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("./supabase/admin", () => ({ createAdminClient: () => ({}) }));

import { dodoPhone, verifyDodoSignature } from "./dodo";

const key = crypto.randomBytes(24);
const secret = `whsec_${key.toString("base64")}`;
const sign = (id: string, ts: string, body: string) =>
  `v1,${crypto.createHmac("sha256", key).update(`${id}.${ts}.${body}`).digest("base64")}`;

describe("verifyDodoSignature (Standard Webhooks)", () => {
  const body = JSON.stringify({ type: "payment.succeeded", data: { payment_id: "pay_1" } });
  const now = 1_798_640_000_000;
  const ts = String(Math.floor(now / 1000));

  it("accepts a correct signature, also among several", () => {
    expect(verifyDodoSignature(body, { id: "msg_1", timestamp: ts, signature: sign("msg_1", ts, body) }, secret, now)).toBe(true);
    expect(verifyDodoSignature(body, { id: "msg_1", timestamp: ts, signature: `v1,AAAA ${sign("msg_1", ts, body)}` }, secret, now)).toBe(true);
  });

  it("rejects a changed body, a wrong id, an old timestamp or missing headers", () => {
    expect(verifyDodoSignature(body + " ", { id: "msg_1", timestamp: ts, signature: sign("msg_1", ts, body) }, secret, now)).toBe(false);
    expect(verifyDodoSignature(body, { id: "msg_2", timestamp: ts, signature: sign("msg_1", ts, body) }, secret, now)).toBe(false);
    const old = String(Math.floor(now / 1000) - 600);
    expect(verifyDodoSignature(body, { id: "msg_1", timestamp: old, signature: sign("msg_1", old, body) }, secret, now)).toBe(false);
    expect(verifyDodoSignature(body, { id: null, timestamp: ts, signature: sign("msg_1", ts, body) }, secret, now)).toBe(false);
    expect(verifyDodoSignature(body, { id: "msg_1", timestamp: ts, signature: sign("msg_1", ts, body) }, "", now)).toBe(false);
  });
});

describe("dodoPhone", () => {
  it("keeps only full international numbers", () => {
    expect(dodoPhone("+1 (434) 555-0100")).toBe("+14345550100");
    expect(dodoPhone("4345550100")).toBeNull();
    expect(dodoPhone(undefined)).toBeNull();
  });
});

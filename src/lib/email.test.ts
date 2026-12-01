import { afterEach, describe, expect, it, vi } from "vitest";

const insert = vi.fn().mockResolvedValue({ error: null });
vi.mock("./supabase/admin", () => ({ createAdminClient: () => ({ from: () => ({ insert }) }) }));

async function load(env: Record<string, string | undefined>) {
  vi.resetModules();
  for (const [k, v] of Object.entries(env)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  return import("./email");
}

afterEach(() => {
  vi.unstubAllGlobals();
  insert.mockClear();
});

describe("renderEmailHtml", () => {
  it("escapes HTML, makes links clickable and keeps line breaks", async () => {
    const { renderEmailHtml } = await load({});
    const html = renderEmailHtml("Hi", "Hello <b>you</b>\nInvoice (download: https://x.test/invoices/1001)");
    expect(html).toContain("Hello &lt;b&gt;you&lt;/b&gt;<br>");
    expect(html).toContain('<a href="https://x.test/invoices/1001" style="color:#0066cc">https://x.test/invoices/1001</a>)');
  });
});

describe("sendEmail", () => {
  it("only logs when Resend is not configured", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { sendEmail } = await load({ RESEND_API_KEY: undefined, EMAIL_FROM: undefined });
    await sendEmail("a@b.test", "access_ready", "S", "B");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ transport: "mock", status: "logged" }));
  });

  it("sends through Resend and records the message id", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: "msg_1" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const { sendEmail } = await load({ RESEND_API_KEY: "re_test_dummy", EMAIL_FROM: "FINAI <noreply@example.test>" });
    await sendEmail("a@b.test", "marketing", "S", "B", { unsubscribeUrl: "https://x.test/u?t=1" });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    const sent = JSON.parse(init.body);
    expect(sent).toMatchObject({ from: "FINAI <noreply@example.test>", to: ["a@b.test"], subject: "S", text: "B" });
    expect(sent.headers).toEqual({ "List-Unsubscribe": "<https://x.test/u?t=1>" });
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ transport: "resend", status: "sent:msg_1" }));
  });

  it("never throws when Resend rejects the message", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ name: "validation_error", message: "domain not verified" }), { status: 403 })));
    const { sendEmail } = await load({ RESEND_API_KEY: "re_test_dummy", EMAIL_FROM: "FINAI <noreply@example.test>" });
    await expect(sendEmail("a@b.test", "access_ready", "S", "B")).resolves.toBeUndefined();
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ status: "failed:403 validation_error domain not verified" }));
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { findTransactionIdByInvoice } from "./authnet";

const ok = { resultCode: "Ok", message: [{ code: "I00001", text: "Successful." }] };
const reply = (body: unknown) => new Response("﻿" + JSON.stringify(body), { status: 200 });

afterEach(() => vi.unstubAllGlobals());

describe("findTransactionIdByInvoice", () => {
  it("finds an unsettled transaction by our order ref", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      reply({ messages: ok, transactions: [{ transId: "1", invoiceNumber: "AAAA" }, { transId: "2", invoiceNumber: "9A11B7A8B225475A" }] }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await expect(findTransactionIdByInvoice("9A11B7A8B225475A")).resolves.toBe("2");
    const sent = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(Object.keys(sent.getUnsettledTransactionListRequest)).toEqual(["merchantAuthentication", "sorting", "paging"]);
  });

  it("prefers the approved attempt when the customer retried after a decline", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      reply({ messages: ok, transactions: [
        { transId: "9", invoiceNumber: "REF", transactionStatus: "declined" },
        { transId: "8", invoiceNumber: "REF", transactionStatus: "capturedPendingSettlement" },
      ] }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await expect(findTransactionIdByInvoice("REF")).resolves.toBe("8");
  });

  it("falls back to recently settled batches", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(reply({ messages: ok }))
      .mockResolvedValueOnce(reply({ messages: ok, batchList: [{ batchId: "B1" }] }))
      .mockResolvedValueOnce(reply({ messages: ok, transactions: [{ transId: "7", invoiceNumber: "REF" }] }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(findTransactionIdByInvoice("REF")).resolves.toBe("7");
  });

  it("reports a clear error when the Transaction Details API is off", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(reply({ messages: { resultCode: "Error", message: [{ code: "E00011", text: "Access denied." }] } })));
    await expect(findTransactionIdByInvoice("REF")).rejects.toThrow("E00011 Access denied.");
  });
});

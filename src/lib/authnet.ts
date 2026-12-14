import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

// Authorize.Net Accept Hosted (docs/SPEC.md §3). Card data is entered on Authorize.Net's
// hosted page; our servers never see card number, CVV or expiry (PCI SAQ A).

const isProd = () => process.env.AUTHORIZENET_ENV === "production";
const apiUrl = () => (isProd() ? "https://api.authorize.net/xml/v1/request.api" : "https://apitest.authorize.net/xml/v1/request.api");
export const hostedFormUrl = () =>
  isProd() ? "https://accept.authorize.net/payment/payment" : "https://test.authorize.net/payment/payment";

const auth = () => ({
  name: process.env.AUTHORIZENET_API_LOGIN_ID!,
  transactionKey: process.env.AUTHORIZENET_TRANSACTION_KEY!,
});

async function call<T>(body: Record<string, unknown>): Promise<T> {
  const res = await fetch(apiUrl(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  // Authorize.Net prefixes JSON responses with a UTF-8 BOM.
  const text = (await res.text()).replace(/^﻿/, "");
  return JSON.parse(text) as T;
}

interface Messages {
  resultCode: "Ok" | "Error";
  message: { code: string; text: string }[];
}

export interface HostedPageInput {
  ref: string; // ≤20 chars, also the invoice number
  amountCents: number;
  description: string; // ≤255 chars
  email: string;
  customerIp: string | null;
  returnUrl: string;
  cancelUrl: string;
}

/** Creates an Accept Hosted token. Field ORDER matters to Authorize.Net's JSON API. */
export async function getHostedPaymentToken(input: HostedPageInput): Promise<string> {
  const settings: [string, unknown][] = [
    ["hostedPaymentReturnOptions", { showReceipt: false, url: input.returnUrl, urlText: "Continue", cancelUrl: input.cancelUrl, cancelUrlText: "Cancel" }],
    ["hostedPaymentButtonOptions", { text: "Pay" }],
    ["hostedPaymentOrderOptions", { show: true, merchantName: "FINAI SOLUTIONS LLC" }],
    ["hostedPaymentPaymentOptions", { cardCodeRequired: true, showCreditCard: true, showBankAccount: false }],
    // Full billing address on every transaction → AVS match → higher approval rate.
    ["hostedPaymentBillingAddressOptions", { show: true, required: true }],
    ["hostedPaymentCustomerOptions", { showEmail: true, requiredEmail: true, addPaymentProfile: false }],
  ];
  const transactionRequest: Record<string, unknown> = {
    transactionType: "authCaptureTransaction",
    amount: (input.amountCents / 100).toFixed(2),
    order: { invoiceNumber: input.ref, description: input.description.slice(0, 255) },
    customer: { email: input.email },
  };
  if (input.customerIp) transactionRequest.customerIP = input.customerIp;
  const r = await call<{ token?: string; messages: Messages }>({
    getHostedPaymentPageRequest: {
      merchantAuthentication: auth(),
      refId: input.ref,
      transactionRequest,
      hostedPaymentSettings: {
        setting: settings.map(([settingName, v]) => ({ settingName, settingValue: JSON.stringify(v) })),
      },
    },
  });
  if (r.messages.resultCode !== "Ok" || !r.token) {
    throw new Error(`Authorize.Net: ${r.messages.message.map((m) => `${m.code} ${m.text}`).join("; ")}`);
  }
  return r.token;
}

export interface TransactionDetails {
  transId: string;
  refTransId?: string;
  responseCode: number; // 1 approved, 2 declined, 3 error, 4 held for review
  responseReasonCode?: number;
  responseReasonDescription?: string;
  transactionType: string;
  transactionStatus: string;
  authAmount?: number;
  settleAmount?: number;
  order?: { invoiceNumber?: string };
  payment?: { creditCard?: { cardNumber?: string; cardType?: string } };
  customer?: { email?: string };
  billTo?: { phoneNumber?: string; firstName?: string; lastName?: string };
  customerIP?: string;
}

/** Source of truth for a transaction: always re-read it from Authorize.Net. */
export async function getTransactionDetails(transId: string): Promise<TransactionDetails> {
  const r = await call<{ transaction?: TransactionDetails; messages: Messages }>({
    getTransactionDetailsRequest: { merchantAuthentication: auth(), transId },
  });
  if (r.messages.resultCode !== "Ok" || !r.transaction) {
    throw new Error(`Authorize.Net details: ${r.messages.message.map((m) => m.text).join("; ")}`);
  }
  return r.transaction;
}

/** Verifies the X-ANET-Signature header (HMAC-SHA512 of the raw body with the Signature Key). */
export function verifyWebhookSignature(rawBody: string, header: string | null): boolean {
  const key = process.env.AUTHORIZENET_SIGNATURE_KEY;
  if (!key || !header) return false;
  const given = header.replace(/^sha512=/i, "").trim().toUpperCase();
  // Authorize.Net's samples differ on whether the hex Signature Key is used as text or as
  // bytes; accept either form (both require knowing the secret key).
  const keys: (string | Buffer)[] = [key];
  if (/^[0-9a-f]+$/i.test(key) && key.length % 2 === 0) keys.push(Buffer.from(key, "hex"));
  return keys.some((k) => {
    const expected = createHmac("sha512", k).update(rawBody, "utf8").digest("hex").toUpperCase();
    return given.length === expected.length && timingSafeEqual(Buffer.from(given), Buffer.from(expected));
  });
}

export interface ListedTransaction {
  transId: string;
  invoiceNumber?: string;
  transactionStatus?: string;
  submitTimeUTC?: string;
}

const FAILED = new Set(["declined", "generalError", "communicationError", "failedReview"]);

/** Best transaction for one order: an approved one if there is any, otherwise the latest attempt. */
function pick(list: ListedTransaction[] | undefined): string | null {
  if (!list?.length) return null;
  return (list.find((t) => !FAILED.has(t.transactionStatus ?? "")) ?? list[0]).transId;
}

async function listUnsettled(): Promise<ListedTransaction[]> {
  const unsettled = await call<{ transactions?: ListedTransaction[]; messages: Messages }>({
    getUnsettledTransactionListRequest: { merchantAuthentication: auth(), sorting: SORT, paging: { limit: "1000", offset: "1" } },
  });
  if (unsettled.messages.resultCode !== "Ok") {
    throw new Error(`Authorize.Net list: ${unsettled.messages.message.map((m) => `${m.code} ${m.text}`).join("; ")}`);
  }
  return unsettled.transactions ?? [];
}

async function listSettled(days: number): Promise<ListedTransaction[]> {
  const now = new Date();
  const from = new Date(now.getTime() - days * 24 * 3600 * 1000);
  const fmt = (d: Date) => d.toISOString().slice(0, 19) + "Z";
  const batches = await call<{ batchList?: { batchId: string }[]; messages: Messages }>({
    getSettledBatchListRequest: { merchantAuthentication: auth(), includeStatistics: "false", firstSettlementDate: fmt(from), lastSettlementDate: fmt(now) },
  });
  const all: ListedTransaction[] = [];
  for (const b of batches.batchList ?? []) {
    const list = await call<{ transactions?: ListedTransaction[]; messages: Messages }>({
      getTransactionListRequest: { merchantAuthentication: auth(), batchId: b.batchId, sorting: SORT, paging: { limit: "1000", offset: "1" } },
    });
    all.push(...(list.transactions ?? []));
  }
  return all;
}

const SORT = { orderBy: "submitTimeUTC", orderDescending: "true" };

/**
 * Transactions of the last `days` days (unsettled + settled), grouped by invoiceNumber (= order ref),
 * newest first. One listing serves any number of orders.
 */
export async function recentTransactionsByInvoice(days = 3): Promise<Map<string, ListedTransaction[]>> {
  const byRef = new Map<string, ListedTransaction[]>();
  for (const t of [...(await listUnsettled()), ...(await listSettled(days))]) {
    if (t.invoiceNumber) byRef.set(t.invoiceNumber, [...(byRef.get(t.invoiceNumber) ?? []), t]);
  }
  return byRef;
}

/** Finds the transaction Authorize.Net created for one of our orders (invoiceNumber = order ref). */
export async function findTransactionIdByInvoice(ref: string): Promise<string | null> {
  const hit = pick((await listUnsettled()).filter((t) => t.invoiceNumber === ref));
  if (hit) return hit;
  return pick((await listSettled(3)).filter((t) => t.invoiceNumber === ref));
}

export function bestTransactionId(list: ListedTransaction[] | undefined): string | null {
  return pick(list);
}

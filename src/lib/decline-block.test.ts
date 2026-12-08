import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("./payments", () => ({ reconcileOrder: vi.fn() }));
vi.mock("./supabase/admin", () => ({ createAdminClient: vi.fn() }));
import { BLOCK_MS, blockedUntil } from "./decline-block";

const now = Date.parse("2026-12-08T12:00:00Z");
const ago = (h: number) => new Date(now - h * 3600 * 1000).toISOString();

describe("decline block", () => {
  it("one decline does not block", () => {
    expect(blockedUntil([ago(1)], now)).toBeNull();
  });
  it("two declines in 24 hours block until 24 hours after the older one", () => {
    expect(blockedUntil([ago(1), ago(5)], now)?.getTime()).toBe(Date.parse(ago(5)) + BLOCK_MS);
  });
  it("declines older than 24 hours do not count", () => {
    expect(blockedUntil([ago(1), ago(25)], now)).toBeNull();
  });
  it("an admin release ignores the declines before it", () => {
    expect(blockedUntil([ago(1), ago(5)], now, ago(2))).toBeNull();
    expect(blockedUntil([ago(1), ago(1.5), ago(5)], now, ago(2))).not.toBeNull();
  });
  it("with three declines the block lasts until the second newest is 24 hours old", () => {
    expect(blockedUntil([ago(1), ago(3), ago(10)], now)?.getTime()).toBe(Date.parse(ago(3)) + BLOCK_MS);
  });
});

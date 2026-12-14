import { describe, expect, it } from "vitest";
import { searchFilter } from "./orders-query";

describe("searchFilter", () => {
  it("searches email, name, phone and Ref", () => {
    const f = searchFilter("john smith")!;
    expect(f).toContain('customer_email.ilike."*john smith*"');
    expect(f).toContain('customer_name.ilike."*john smith*"');
    expect(f).toContain('customer_phone.ilike."*john smith*"');
    expect(f).toContain('ref.ilike."*john smith*"');
    expect(f).not.toContain("customer_phone_digits");
  });
  it("matches a phone by digits only", () => {
    expect(searchFilter("434 996-0679")).toContain('customer_phone_digits.like."*4349960679*"');
  });
  it("drops characters that would break the filter", () => {
    const f = searchFilter('a,b)(c*"d:e%')!;
    expect(f).toContain('"*a b c d e*"');
    expect(searchFilter("  ,() ")).toBeNull();
  });
});

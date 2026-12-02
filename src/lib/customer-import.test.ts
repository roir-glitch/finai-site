import { describe, expect, it } from "vitest";
import { planImport } from "./customer-import";

const courses = [
  { id: "c1", title: "AI Automation Playbook" },
  { id: "c2", title: "Creative AI: Art, Music & Design" },
  { id: "c3", title: "AI Fundamentals: The Complete Guide" },
];

describe("planImport", () => {
  it("matches WooCommerce items to courses and reports the rest", () => {
    const csv = 'Order ID,Billing Email,Item Name\n1,Ann@Example.com,"AI Automation Playbook x 1; Creative AI: Art, Music &amp; Design"\n2,ann@example.com,Starter\n3,bob@example.com,AI Fundamentals: The Complete Guide\n';
    const { rows } = planImport(csv, courses);
    expect(rows).toEqual([
      { email: "ann@example.com", courseIds: ["c1", "c2"], titles: ["AI Automation Playbook", "Creative AI: Art, Music & Design"], unmatched: ["Starter"] },
      { email: "bob@example.com", courseIds: ["c3"], titles: ["AI Fundamentals: The Complete Guide"], unmatched: [] },
    ]);
  });
  it("explains a file without the needed columns", () => {
    expect(planImport("a,b\n1,2\n", courses).error).toContain("email column");
  });
});

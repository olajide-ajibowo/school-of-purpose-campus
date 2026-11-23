import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import schema from "../schema.ts";
import { api } from "../_generated/api.js";
import { modules } from "../test.setup.ts";

async function setup() {
  const t = convexTest(schema, modules);
  await t.run(async (ctx) => {
    await ctx.db.insert("users", { tokenIdentifier: "test|admin", role: "admin" });
    await ctx.db.insert("users", { tokenIdentifier: "test|s", role: "student" });
  });
  return { t, admin: t.withIdentity({ tokenIdentifier: "test|admin" }), student: t.withIdentity({ tokenIdentifier: "test|s" }) };
}

describe("programmes", () => {
  it("creates free and paid programmes, hidden until published", async () => {
    const { admin, student } = await setup();
    await admin.mutation(api.academics.programmes.create, { title: "School of Purpose Programme", description: "Free foundation", paid: false, durationWeeks: 13 });
    const paidId = await admin.mutation(api.academics.programmes.create, { title: "Purpose for Leaders", description: "Specialised", paid: true, priceNaira: 50000, durationWeeks: 8 });
    const rows = await admin.query(api.academics.programmes.list, {});
    expect(rows.map((r) => [r.title, r.accessType, r.priceNgn, r.isPublished])).toEqual([
      ["School of Purpose Programme", "free", 0, false],
      ["Purpose for Leaders", "paid", 5_000_000, false],
    ]);
    await expect(student.mutation(api.academics.programmes.create, { title: "X", description: "Y", paid: false, durationWeeks: 4 })).rejects.toThrow();
    await expect(admin.mutation(api.academics.programmes.create, { title: "purpose for leaders", description: "dup", paid: false, durationWeeks: 4 })).rejects.toThrow(/already exists/);
    await expect(admin.mutation(api.academics.programmes.create, { title: "Z", description: "Y", paid: true, durationWeeks: 4 })).rejects.toThrow(/fee/);

    await admin.mutation(api.academics.catalog.setProgrammePublished, { programmeId: paidId, isPublished: true });
    const offers = await student.query(api.academics.pricing.publicOfferings, {});
    expect(offers.map((o) => [o.title, o.accessType, o.priceNgn])).toEqual([["Purpose for Leaders", "paid", 5_000_000]]);

    await admin.mutation(api.academics.programmes.setArchived, { programmeId: paidId, archived: true });
    expect(await student.query(api.academics.pricing.publicOfferings, {})).toEqual([]);
  });
});

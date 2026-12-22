import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import schema from "../schema.ts";
import { api } from "../_generated/api.js";
import { modules } from "../test.setup.ts";

const post = { title: "Grace", scripture: "Eph 2:8", body: "By grace.", kind: "devotional" as const };

async function setup() {
  const t = convexTest(schema, modules);
  const bibleId = await t.run(async (ctx) => {
    await ctx.db.insert("users", { tokenIdentifier: "test|admin", role: "admin" });
    await ctx.db.insert("users", { tokenIdentifier: "test|lead", role: "student", chapelLeader: true });
    await ctx.db.insert("users", { tokenIdentifier: "test|stu", role: "student" });
    return await ctx.db.insert("devotions", { title: "Genesis 1", scripture: "Gen 1", body: "x", publishedAt: "2026-12-01", kind: "bible", book: "Genesis", seq: 1 });
  });
  return { t, bibleId, lead: t.withIdentity({ tokenIdentifier: "test|lead" }), stu: t.withIdentity({ tokenIdentifier: "test|stu" }) };
}

describe("Chapel Leader", () => {
  it("can post, edit, see reads and remove; a student cannot", async () => {
    const { lead, stu } = await setup();
    await expect(stu.mutation(api.campus.chapel.create, post)).rejects.toThrow(/Chapel Leader/);
    const id = await lead.mutation(api.campus.chapel.create, post);
    await stu.mutation(api.campus.chapel.markRead, { devotionId: id });
    expect(await lead.query(api.campus.chapel.readCount, { devotionId: id })).toBe(1);
    await expect(stu.query(api.campus.chapel.readCount, { devotionId: id })).rejects.toThrow(/Chapel Leader/);
    await lead.mutation(api.campus.chapel.update, { devotionId: id, ...post, title: "Amazing grace" });
    expect((await stu.query(api.campus.chapel.list, {})).find((d) => d._id === id)?.title).toBe("Amazing grace");
    await expect(stu.mutation(api.campus.chapel.remove, { devotionId: id })).rejects.toThrow(/Chapel Leader/);
    await lead.mutation(api.campus.chapel.remove, { devotionId: id });
    expect((await stu.query(api.campus.chapel.list, {})).some((d) => d._id === id)).toBe(false);
  });

  it("cannot change Audio Bible Study episodes or open admin lists", async () => {
    const { lead, bibleId } = await setup();
    await expect(lead.mutation(api.campus.chapel.remove, { devotionId: bibleId })).rejects.toThrow(/can't be changed/);
    await expect(lead.query(api.users.listUsers, {})).rejects.toThrow(/Admin/);
    await expect(lead.query(api.vacancies.list, {})).rejects.toThrow(/Admin/);
  });
});

import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import schema from "../schema.ts";
import { internal } from "../_generated/api.js";
import { modules } from "../test.setup.ts";

async function seed(t: ReturnType<typeof convexTest>) {
  return await t.run(async (ctx) => {
    const owner = await ctx.db.insert("users", { role: "owner", email: "owner@x.com", name: "Olajide Ajibowo" });
    const student = await ctx.db.insert("users", { role: "student", email: "grace@x.com", name: "Grace Adeyemi" });
    const quiet = await ctx.db.insert("users", { role: "student", email: "quiet@x.com", name: "Quiet One" });
    await ctx.db.insert("notificationPrefs", { userId: quiet, reviews: true, messages: true, engagement: false, weeklyLetter: false });
    return { owner, student, quiet };
  });
}

describe("engagement emails", () => {
  it("test mode (the default) sends nothing to students", async () => {
    const t = convexTest(schema, modules);
    await seed(t);
    expect(await t.query(internal.engagement.engine.welcomeBatch, { room: 50 })).toEqual([]);
  });

  it("live mode welcomes new students by name, and respects the switch-off", async () => {
    const t = convexTest(schema, modules);
    const ids = await seed(t);
    await t.run(async (ctx) => { await ctx.db.insert("schoolSettings", { engagementMode: "live" }); });
    const jobs = await t.query(internal.engagement.engine.welcomeBatch, { room: 50 });
    expect(jobs.map((j) => j.email)).toEqual(["grace@x.com"]);
    expect(jobs[0].subject).toBe("Grace, your seat is saved");
    expect(jobs[0].key).toBe("welcome:welcome");
    await t.mutation(internal.engagement.engine.record, { userId: ids.student, key: "welcome:welcome" });
    // Already welcomed, and the two-day gap applies: nothing more today.
    expect(await t.query(internal.engagement.engine.welcomeBatch, { room: 50 })).toEqual([]);
  });

  it("a scheduled Monday Letter reaches only the owner in test mode", async () => {
    const t = convexTest(schema, modules);
    const ids = await seed(t);
    await t.run(async (ctx) => {
      await ctx.db.insert("mondayLetters", { title: "On waiting seasons", body: "Some words for the week ahead, written with care.", status: "scheduled", sendAt: Date.now() - 1000, authorId: ids.owner, updatedAt: Date.now() });
    });
    const batch = await t.query(internal.engagement.letters.dueBatch, { room: 50 });
    expect(batch.jobs.map((j) => j.email)).toEqual(["owner@x.com"]);
    expect(batch.jobs[0].subject).toBe("Olajide: On waiting seasons");
    expect(batch.done).toBe(false);
  });
});

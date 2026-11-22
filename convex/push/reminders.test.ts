import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import schema from "../schema.ts";
import { internal } from "../_generated/api.js";
import { modules } from "../test.setup.ts";

async function setup() {
  const t = convexTest(schema, modules);
  const startsAt = new Date(Date.now() + 30 * 60000).toISOString();
  const ids = await t.run(async (ctx) => {
    const on = await ctx.db.insert("users", { tokenIdentifier: "test|on", role: "student", name: "Ada" });
    const off = await ctx.db.insert("users", { tokenIdentifier: "test|off", role: "student", name: "Bayo" });
    const left = await ctx.db.insert("users", { tokenIdentifier: "test|left", role: "student", name: "Chi" });
    await ctx.db.insert("notificationPrefs", { userId: off, reviews: true, messages: true, classes: false });
    const programmeId = await ctx.db.insert("programmes", { title: "P", description: "D", isPublished: true });
    const cohortId = await ctx.db.insert("cohorts", { programmeId, name: "C1", startDate: "2027-01-01", endDate: "2027-04-01", capacity: 10, isOpen: true });
    await ctx.db.insert("enrolments", { userId: on, cohortId, programmeId, status: "active" });
    await ctx.db.insert("enrolments", { userId: off, cohortId, programmeId, status: "active" });
    await ctx.db.insert("enrolments", { userId: left, cohortId, programmeId, status: "withdrawn" });
    const sessionId = await ctx.db.insert("sessions", { cohortId, title: "Purpose 101", lecturerName: "Dr Ola", startsAt, durationMin: 60 });
    return { on, off, left, sessionId };
  });
  return { t, startsAt, ...ids };
}

describe("class reminders", () => {
  it("notifies active students who kept class reminders on, linking to the class", async () => {
    const { t, startsAt, sessionId, on } = await setup();
    await t.mutation(internal.push.reminders.classReminder, { sessionId, startsAt });
    const rows = await t.run((ctx) => ctx.db.query("notifications").collect());
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ userId: on, category: "classes", link: `/classes/${sessionId}`, read: false });
    expect(rows[0]!.title).toContain("Purpose 101");
  });

  it("sends nothing if the class was moved or deleted after the reminder was set", async () => {
    const { t, startsAt, sessionId } = await setup();
    await t.run((ctx) => ctx.db.patch("sessions", sessionId, { startsAt: new Date(Date.now() + 86400000).toISOString() }));
    await t.mutation(internal.push.reminders.classReminder, { sessionId, startsAt });
    expect(await t.run((ctx) => ctx.db.query("notifications").collect())).toHaveLength(0);
  });
});

import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import schema from "../schema.ts";
import { api } from "../_generated/api.js";
import { modules } from "../test.setup.ts";

async function setup() {
  const t = convexTest(schema, modules);
  const ids = await t.run(async (ctx) => {
    await ctx.db.insert("users", { tokenIdentifier: "test|a", role: "admin", email: "a@example.com" });
    const studentId = await ctx.db.insert("users", { tokenIdentifier: "test|s", role: "student", email: "s@example.com" });
    const programmeId = await ctx.db.insert("programmes", { title: "P", description: "D", isPublished: true });
    const cohortId = await ctx.db.insert("cohorts", { programmeId, name: "C1", startDate: "2027-01-15", endDate: "2027-04-15", capacity: 5, isOpen: true });
    const startsAt = new Date(Date.now() + 86_400_000).toISOString();
    const slotId = await ctx.db.insert("interviewSlots", { cohortId, startsAt, durationMinutes: 30, location: "https://meet.example.com/saved" });
    const openSlotId = await ctx.db.insert("interviewSlots", { cohortId, startsAt: new Date(Date.now() + 2 * 86_400_000).toISOString(), durationMinutes: 30 });
    await ctx.db.insert("interviewBookings", { slotId, cohortId, userId: studentId });
    return { studentId, slotId, openSlotId };
  });
  return { t, ids, admin: t.withIdentity({ tokenIdentifier: "test|a" }), student: t.withIdentity({ tokenIdentifier: "test|s" }) };
}

describe("sharing interview links", () => {
  it("shares the saved link by default and shows it on the student's dashboard", async () => {
    const { t, ids, admin, student } = await setup();
    await admin.mutation(api.academics.interviews.shareLink, { slotId: ids.slotId });
    const next = await student.query(api.academics.interviews.myNext, {});
    expect(next?.location).toBe("https://meet.example.com/saved");
    expect(next?.sharedAt).not.toBeNull();
    const notes = await t.run((ctx) => ctx.db.query("notifications").withIndex("by_user", (q) => q.eq("userId", ids.studentId)).take(5));
    expect(notes).toHaveLength(1);
  });

  it("lets staff send a different link for one person", async () => {
    const { ids, admin, student } = await setup();
    await admin.mutation(api.academics.interviews.shareLink, { slotId: ids.slotId, link: "https://zoom.example.com/j/1" });
    expect((await student.query(api.academics.interviews.myNext, {}))?.location).toBe("https://zoom.example.com/j/1");
  });

  it("refuses students, unbooked times and non-web links", async () => {
    const { ids, admin, student } = await setup();
    await expect(student.mutation(api.academics.interviews.shareLink, { slotId: ids.slotId })).rejects.toThrow(/Admin/);
    await expect(admin.mutation(api.academics.interviews.shareLink, { slotId: ids.openSlotId, link: "https://x.example.com" })).rejects.toThrow(/booked/);
    await expect(admin.mutation(api.academics.interviews.shareLink, { slotId: ids.slotId, link: "javascript:alert(1)" })).rejects.toThrow(/https/);
  });
});

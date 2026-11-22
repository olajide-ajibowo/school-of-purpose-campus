import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import schema from "../schema.ts";
import { api, internal } from "../_generated/api.js";
import { modules } from "../test.setup.ts";
import { classWindow } from "../lib/classWindow.ts";

async function setup() {
  const t = convexTest(schema, modules);
  const sessionId = await t.run(async (ctx) => {
    await ctx.db.insert("users", { tokenIdentifier: "test|lect", role: "lecturer", name: "Dr Ola" });
    const inId = await ctx.db.insert("users", { tokenIdentifier: "test|in", role: "student", name: "Ada" });
    await ctx.db.insert("users", { tokenIdentifier: "test|out", role: "student", name: "Bayo" });
    const programmeId = await ctx.db.insert("programmes", { title: "P", description: "D", isPublished: true });
    const cohortId = await ctx.db.insert("cohorts", { programmeId, name: "C1", startDate: "2027-01-01", endDate: "2027-04-01", capacity: 10, isOpen: true });
    await ctx.db.insert("enrolments", { userId: inId, cohortId, programmeId, status: "active" });
    return await ctx.db.insert("sessions", { cohortId, title: "Purpose 101", lecturerName: "Dr Ola", startsAt: new Date().toISOString(), durationMin: 60 });
  });
  return {
    t,
    sessionId,
    lecturer: t.withIdentity({ tokenIdentifier: "test|lect" }),
    student: t.withIdentity({ tokenIdentifier: "test|in" }),
    outsider: t.withIdentity({ tokenIdentifier: "test|out" }),
  };
}

describe("live classroom", () => {
  it("opens 15 minutes early and closes an hour after the planned end", () => {
    const start = "2027-01-01T10:00:00.000Z";
    const at = (iso: string) => classWindow(start, 60, Date.parse(iso));
    expect(at("2027-01-01T09:44:00.000Z")).toBe("early");
    expect(at("2027-01-01T09:46:00.000Z")).toBe("open");
    expect(at("2027-01-01T11:59:00.000Z")).toBe("open");
    expect(at("2027-01-01T12:01:00.000Z")).toBe("ended");
  });

  it("only lets enrolled students and staff into a class room", async () => {
    const { sessionId, student, outsider, lecturer } = await setup();
    const mine = await student.query(internal.live.classroom.accessForToken, { sessionId });
    expect(mine).toMatchObject({ isStaff: false, name: "Ada", window: "open", roomName: `class-${sessionId}` });
    expect((await lecturer.query(internal.live.classroom.accessForToken, { sessionId })).isStaff).toBe(true);
    await expect(outsider.query(internal.live.classroom.accessForToken, { sessionId })).rejects.toThrow(/not available/);
    await expect(outsider.mutation(api.live.classroom.askQuestion, { sessionId, text: "Hi" })).rejects.toThrow(/not available/);
  });

  it("collects questions, lets only staff mark them answered, and clears them with the class", async () => {
    const { t, sessionId, student, lecturer } = await setup();
    await expect(student.mutation(api.live.classroom.askQuestion, { sessionId, text: "   " })).rejects.toThrow(/type your question/);
    await student.mutation(api.live.classroom.askQuestion, { sessionId, text: "What is a calling?" });
    const [q] = await lecturer.query(api.live.classroom.questions, { sessionId });
    expect(q).toMatchObject({ text: "What is a calling?", author: "Ada", answered: false, mine: false });
    await expect(student.mutation(api.live.classroom.setAnswered, { questionId: q!._id, answered: true })).rejects.toThrow(/Staff/);
    await lecturer.mutation(api.live.classroom.setAnswered, { questionId: q!._id, answered: true });
    expect((await student.query(api.live.classroom.questions, { sessionId }))[0]).toMatchObject({ answered: true, mine: true });
    await lecturer.mutation(api.live.sessions.deleteSession, { sessionId });
    expect(await t.run((ctx) => ctx.db.query("classQuestions").collect())).toHaveLength(0);
  });
});

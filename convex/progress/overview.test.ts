import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import schema from "../schema.ts";
import { api } from "../_generated/api.js";
import { modules } from "../test.setup.ts";
import { assessStanding, expectedPace } from "./standing.ts";

const DAY = 86_400_000;
const NOW = Date.parse("2027-02-15T00:00:00.000Z");
const base = { lessonsPct: 50, expectedPct: 50, attendancePct: 90, examAvg: 85, lastActive: NOW - DAY, cohortStarted: true, now: NOW };

describe("standing rules", () => {
  it("measures timetable pace and clamps it to 0-100", () => {
    expect(expectedPace("2027-01-01", "2027-03-01", Date.parse("2027-01-30T12:00:00Z"))).toBe(50);
    expect(expectedPace("2027-01-01", "2027-03-01", Date.parse("2026-12-01"))).toBe(0);
    expect(expectedPace("2027-01-01", "2027-03-01", Date.parse("2027-06-01"))).toBe(100);
    expect(expectedPace("bad", "2027-03-01", NOW)).toBe(0);
  });

  it("is on track with no concerns, watch with one, behind with two or more", () => {
    expect(assessStanding(base)).toEqual({ status: "on_track", reasons: [] });
    expect(assessStanding({ ...base, attendancePct: 60 }).status).toBe("watch");
    const r = assessStanding({ ...base, attendancePct: 60, examAvg: 70, lastActive: NOW - 20 * DAY });
    expect(r.status).toBe("behind");
    expect(r.reasons).toHaveLength(3);
  });

  it("allows a little slack on pace and ignores missing data", () => {
    expect(assessStanding({ ...base, lessonsPct: 31, expectedPct: 50 }).status).toBe("on_track");
    expect(assessStanding({ ...base, lessonsPct: 29, expectedPct: 50 }).status).toBe("watch");
    expect(assessStanding({ ...base, attendancePct: null, examAvg: null }).status).toBe("on_track");
    // Before the cohort starts, no activity is not a concern.
    expect(assessStanding({ ...base, lastActive: null, cohortStarted: false }).status).toBe("on_track");
    expect(assessStanding({ ...base, lastActive: null }).reasons).toEqual(["No activity yet"]);
  });
});

async function setup() {
  const t = convexTest(schema, modules);
  const ids = await t.run(async (ctx) => {
    await ctx.db.insert("users", { tokenIdentifier: "test|lect", role: "lecturer", name: "Dr Ola" });
    const ada = await ctx.db.insert("users", { tokenIdentifier: "test|ada", role: "student", name: "Ada" });
    const bayo = await ctx.db.insert("users", { tokenIdentifier: "test|bayo", role: "student", name: "Bayo" });
    const programmeId = await ctx.db.insert("programmes", { title: "Purpose", description: "D", isPublished: true });
    const now = Date.now();
    const cohortId = await ctx.db.insert("cohorts", {
      programmeId,
      name: "C1",
      startDate: new Date(now - 30 * DAY).toISOString().slice(0, 10),
      endDate: new Date(now + 30 * DAY).toISOString().slice(0, 10),
      capacity: 10,
      isOpen: true,
    });
    for (const userId of [ada, bayo]) await ctx.db.insert("enrolments", { userId, cohortId, programmeId, status: "active" });
    const courseId = await ctx.db.insert("courses", { programmeId, level: 100, order: 1, title: "Awaken", description: "", outcome: "", source: "" });
    const lessons = [];
    for (let i = 0; i < 4; i++) lessons.push(await ctx.db.insert("lessons", { courseId, order: i, title: `L${i}`, kind: "reading", body: "" }));
    for (const lessonId of lessons) await ctx.db.insert("lessonProgress", { userId: ada, lessonId, courseId });
    const past = await ctx.db.insert("sessions", { cohortId, courseId, title: "Past", lecturerName: "Dr Ola", startsAt: new Date(now - 2 * DAY).toISOString(), durationMin: 60 });
    await ctx.db.insert("sessions", { cohortId, courseId, title: "Next", lecturerName: "Dr Ola", startsAt: new Date(now + 2 * DAY).toISOString(), durationMin: 60 });
    await ctx.db.insert("attendance", { sessionId: past, userId: ada, joinedAt: new Date(now - 2 * DAY).toISOString() });
    return { cohortId };
  });
  return { t, ...ids };
}

describe("progress overview", () => {
  it("shows a student their lessons, attendance and the next class", async () => {
    const { t } = await setup();
    const [mine] = (await t.withIdentity({ tokenIdentifier: "test|ada" }).query(api.progress.overview.mine, {})) ?? [];
    expect(mine).toMatchObject({
      programmeTitle: "Purpose",
      lessons: { done: 4, total: 4, pct: 100 },
      courses: { done: 1, total: 1 },
      attendance: { pct: 100, attended: 1, counted: 1 },
      standing: { status: "on_track" },
    });
    expect(mine!.next.course).toBeNull();
    expect(mine!.next.session?.title).toBe("Next");
  });

  it("lists students falling behind first, and only for staff", async () => {
    const { t, cohortId } = await setup();
    const res = await t.withIdentity({ tokenIdentifier: "test|lect" }).query(api.progress.overview.cohortStanding, { cohortId });
    expect(res.students.map((s) => [s.name, s.status])).toEqual([["Bayo", "behind"], ["Ada", "on_track"]]);
    expect(res.students[0]!.reasons).toEqual(expect.arrayContaining(["No activity yet"]));
    await expect(t.withIdentity({ tokenIdentifier: "test|ada" }).query(api.progress.overview.cohortStanding, { cohortId })).rejects.toThrow();
  });
});

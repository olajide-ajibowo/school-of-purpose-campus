import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import schema from "../schema.ts";
import { api } from "../_generated/api.js";
import { modules } from "../test.setup.ts";
import { autoStatus, effectiveStatus, joinCounts } from "../lib/attendanceRules.ts";

const MIN = 60_000;

describe("attendance rules", () => {
  const start = "2027-01-10T10:00:00.000Z";
  const session = { startsAt: start, durationMin: 60 };
  it("reads the join time: within 15 minutes is present, later is late", () => {
    expect(autoStatus("2027-01-10T09:55:00.000Z", start)).toBe("present");
    expect(autoStatus("2027-01-10T10:15:00.000Z", start)).toBe("present");
    expect(autoStatus("2027-01-10T10:16:00.000Z", start)).toBe("late");
  });
  it("a hand mark wins; no row is absent", () => {
    expect(effectiveStatus(null, session)).toBe("absent");
    expect(effectiveStatus({ joinedAt: "2027-01-10T10:30:00.000Z" }, session)).toBe("late");
    expect(effectiveStatus({ joinedAt: "2027-01-10T10:30:00.000Z", status: "present" }, session)).toBe("present");
  });
  it("only counts taps from 15 minutes before the start until the end", () => {
    const t = Date.parse(start);
    expect(joinCounts(session, t - 20 * MIN)).toBe(false);
    expect(joinCounts(session, t - 10 * MIN)).toBe(true);
    expect(joinCounts(session, t + 59 * MIN)).toBe(true);
    expect(joinCounts(session, t + 61 * MIN)).toBe(false);
  });
});

async function setup(startOffsetMin: number) {
  const t = convexTest(schema, modules);
  const ids = await t.run(async (ctx) => {
    await ctx.db.insert("users", { tokenIdentifier: "test|lect", role: "lecturer", name: "Dr Ola" });
    const ada = await ctx.db.insert("users", { tokenIdentifier: "test|ada", role: "student", name: "Ada" });
    const bayo = await ctx.db.insert("users", { tokenIdentifier: "test|bayo", role: "student", name: "Bayo" });
    const chi = await ctx.db.insert("users", { tokenIdentifier: "test|chi", role: "student", name: "Chi" });
    const programmeId = await ctx.db.insert("programmes", { title: "Purpose", description: "D", isPublished: true });
    const cohortId = await ctx.db.insert("cohorts", { programmeId, name: "C1", startDate: "2020-01-01", endDate: "2099-01-01", capacity: 10, isOpen: true });
    for (const userId of [ada, bayo, chi]) await ctx.db.insert("enrolments", { userId, cohortId, programmeId, status: "active" });
    const sessionId = await ctx.db.insert("sessions", {
      cohortId, title: "Live", lecturerName: "Dr Ola", durationMin: 60,
      startsAt: new Date(Date.now() + startOffsetMin * MIN).toISOString(), meetingUrl: "https://zoom.us/j/123",
    });
    return { ada, bayo, chi, cohortId, sessionId };
  });
  const as = (who: string) => t.withIdentity({ tokenIdentifier: `test|${who}`, subject: `x-${who}` });
  return { t, ids, as };
}

describe("class register", () => {
  it("logs students who tap Join during class and lets a class rep confirm them", async () => {
    const { ids, as } = await setup(-5);
    await as("ada").mutation(api.live.sessions.recordLinkJoin, { sessionId: ids.sessionId });

    // Students cannot see the register until appointed.
    expect(await as("bayo").query(api.live.register.forSession, { sessionId: ids.sessionId })).toBeNull();
    await as("lect").mutation(api.live.register.setRep, { cohortId: ids.cohortId, userId: ids.bayo, on: true });

    const reg = await as("bayo").query(api.live.register.forSession, { sessionId: ids.sessionId });
    expect(reg?.role).toBe("rep");
    const ada = reg!.rows.find((r) => r.name === "Ada")!;
    expect(ada.joinedAt).not.toBeNull();
    expect(ada.suggested).toBe("present");
    expect(ada.status).toBeNull();

    // A rep may mark attendance but not rate participation.
    await as("bayo").mutation(api.live.register.mark, { sessionId: ids.sessionId, userId: ids.chi, status: "excused" });
    await expect(as("bayo").mutation(api.live.register.mark, { sessionId: ids.sessionId, userId: ids.chi, status: "present", participation: 80 })).rejects.toThrow();

    const r = await as("bayo").mutation(api.live.register.confirmJoins, { sessionId: ids.sessionId, markOthersAbsent: true });
    expect(r).toEqual({ confirmed: 1, absent: 1 }); // Ada confirmed, Bayo absent, Chi kept as excused.
    const after = await as("lect").query(api.live.register.forSession, { sessionId: ids.sessionId });
    expect(after!.rows.map((x) => [x.name, x.status])).toEqual([["Ada", "present"], ["Bayo", "absent"], ["Chi", "excused"]]);
    expect(after!.rows.find((x) => x.name === "Ada")!.markedByName).toBe("Bayo");
  });

  it("does not record a tap after the class has ended", async () => {
    const { t, ids, as } = await setup(-120);
    await as("ada").mutation(api.live.sessions.recordLinkJoin, { sessionId: ids.sessionId });
    const rows = await t.run((ctx) => ctx.db.query("attendance").collect());
    expect(rows).toHaveLength(0);
  });
});

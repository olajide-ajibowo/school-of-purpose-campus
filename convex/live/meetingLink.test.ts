import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import schema from "../schema.ts";
import { api } from "../_generated/api.js";
import { modules } from "../test.setup.ts";
import { meetingProvider, normaliseMeetingLink } from "./meetingLink.ts";

async function setup() {
  const t = convexTest(schema, modules);
  const cohortId = await t.run(async (ctx) => {
    await ctx.db.insert("users", { tokenIdentifier: "test|lect", role: "lecturer", name: "Dr Ola" });
    const inId = await ctx.db.insert("users", { tokenIdentifier: "test|in", role: "student", name: "Ada" });
    await ctx.db.insert("users", { tokenIdentifier: "test|out", role: "student", name: "Bayo" });
    const programmeId = await ctx.db.insert("programmes", { title: "P", description: "D", isPublished: true });
    const id = await ctx.db.insert("cohorts", { programmeId, name: "C1", startDate: "2027-01-01", endDate: "2027-04-01", capacity: 10, isOpen: true });
    await ctx.db.insert("enrolments", { userId: inId, cohortId: id, programmeId, status: "active" });
    return id;
  });
  const base = { cohortId, title: "Purpose 101", lecturerName: "Dr Ola", startsAt: new Date(Date.now() - 5 * 60_000).toISOString(), durationMin: 60 };
  return {
    t,
    base,
    lecturer: t.withIdentity({ tokenIdentifier: "test|lect" }),
    student: t.withIdentity({ tokenIdentifier: "test|in" }),
    outsider: t.withIdentity({ tokenIdentifier: "test|out" }),
  };
}

describe("meeting links", () => {
  it("accepts real https links, adds https:// when missing, and rejects junk", () => {
    expect(normaliseMeetingLink("meet.google.com/abc-defg-hij")).toBe("https://meet.google.com/abc-defg-hij");
    expect(normaliseMeetingLink(" https://zoom.us/j/123 ")).toBe("https://zoom.us/j/123");
    expect(normaliseMeetingLink("http://zoom.us/j/123")).toBeNull();
    expect(normaliseMeetingLink("javascript:alert(1)")).toBeNull();
    expect(normaliseMeetingLink("not a link")).toBeNull();
    expect(normaliseMeetingLink("")).toBeNull();
  });

  it("names the common services", () => {
    expect(meetingProvider("https://meet.google.com/x")).toBe("Google Meet");
    expect(meetingProvider("https://us02web.zoom.us/j/1")).toBe("Zoom");
    expect(meetingProvider("https://www.youtube.com/live/abc")).toBe("YouTube Live");
    expect(meetingProvider("https://meet.jit.si/room")).toBe("Jitsi Meet");
    expect(meetingProvider("https://example.org/room")).toBe("the meeting link");
  });

  it("schedules a link class, records attendance on join, and keeps outsiders out", async () => {
    const { t, base, lecturer, student, outsider } = await setup();
    const sessionId = await lecturer.mutation(api.live.sessions.createSession, { ...base, meetingUrl: "meet.google.com/abc-defg-hij" });
    const url = await student.mutation(api.live.sessions.recordLinkJoin, { sessionId });
    expect(url).toBe("https://meet.google.com/abc-defg-hij");
    // A second tap does not add a duplicate register entry.
    await student.mutation(api.live.sessions.recordLinkJoin, { sessionId });
    const rows = await t.run((ctx) => ctx.db.query("attendance").collect());
    expect(rows).toHaveLength(1);
    await expect(outsider.mutation(api.live.sessions.recordLinkJoin, { sessionId })).rejects.toThrow();
  });

  it("rejects a bad link and can switch a class back to the in-app classroom", async () => {
    const { t, base, lecturer, student } = await setup();
    await expect(lecturer.mutation(api.live.sessions.createSession, { ...base, meetingUrl: "not a link" })).rejects.toThrow();
    const sessionId = await lecturer.mutation(api.live.sessions.createSession, { ...base, meetingUrl: "https://zoom.us/j/1" });
    await expect(student.mutation(api.live.sessions.setMeetingLink, { sessionId, meetingUrl: "" })).rejects.toThrow();
    await lecturer.mutation(api.live.sessions.setMeetingLink, { sessionId, meetingUrl: "" });
    const session = await t.run((ctx) => ctx.db.get("sessions", sessionId));
    expect(session?.meetingUrl).toBeUndefined();
  });
});

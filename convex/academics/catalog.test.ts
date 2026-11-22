import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import schema from "../schema.ts";
import { api } from "../_generated/api.js";
import { modules } from "../test.setup.ts";
import { lessonHasContent, LESSON_PLACEHOLDER } from "../lib/lessons.ts";

async function setup() {
  const t = convexTest(schema, modules);
  const ids = await t.run(async (ctx) => {
    await ctx.db.insert("users", { tokenIdentifier: "test|admin", role: "admin" });
    const programmeId = await ctx.db.insert("programmes", { title: "P", description: "D", isPublished: true });
    const courseId = await ctx.db.insert("courses", { programmeId, level: 100, order: 1, title: "C", description: "", outcome: "", source: "" });
    // Older data can have gaps and duplicate orders; reordering must still be stable.
    const a = await ctx.db.insert("lessons", { courseId, order: 1, title: "A", kind: "reading", body: "x" });
    const b = await ctx.db.insert("lessons", { courseId, order: 4, title: "B", kind: "reading", body: "x" });
    const c = await ctx.db.insert("lessons", { courseId, order: 4, title: "C", kind: "reading", body: "x" });
    return { courseId, a, b, c };
  });
  const admin = t.withIdentity({ tokenIdentifier: "test|admin" });
  const titles = async () => {
    const data = await admin.query(api.academics.catalog.getCourse, { courseId: ids.courseId });
    return data && !data.locked ? data.lessons.map((l) => l.title) : [];
  };
  return { t, admin, ids, titles };
}

describe("moveLesson", () => {
  it("swaps neighbours and renumbers the course", async () => {
    const { admin, ids, titles } = await setup();
    await admin.mutation(api.academics.catalog.moveLesson, { lessonId: ids.c, direction: "up" });
    expect(await titles()).toEqual(["A", "C", "B"]);
    await admin.mutation(api.academics.catalog.moveLesson, { lessonId: ids.c, direction: "up" });
    expect(await titles()).toEqual(["C", "A", "B"]);
  });

  it("does nothing at the edges", async () => {
    const { admin, ids, titles } = await setup();
    await admin.mutation(api.academics.catalog.moveLesson, { lessonId: ids.a, direction: "up" });
    expect(await titles()).toEqual(["A", "B", "C"]);
  });

  it("is admin only", async () => {
    const { t, ids } = await setup();
    await expect(t.mutation(api.academics.catalog.moveLesson, { lessonId: ids.a, direction: "down" })).rejects.toThrow();
  });

  it("adds new lessons after the highest existing position", async () => {
    const { admin, ids, titles } = await setup();
    await admin.mutation(api.academics.catalog.createLesson, { courseId: ids.courseId, title: "D", kind: "reading", body: "y" });
    const list = await titles();
    expect(list[list.length - 1]).toBe("D");
  });
});

describe("lessonHasContent", () => {
  it("treats the seeded placeholder and blanks as empty", () => {
    expect(lessonHasContent(LESSON_PLACEHOLDER)).toBe(false);
    expect(lessonHasContent("  ")).toBe(false);
    expect(lessonHasContent("Purpose is...")).toBe(true);
  });
});

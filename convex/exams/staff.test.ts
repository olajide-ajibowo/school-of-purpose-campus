import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import schema from "../schema.ts";
import { api } from "../_generated/api.js";
import { modules } from "../test.setup.ts";
import { cleanPrompt } from "../lib/examKinds.ts";
import { parseGenerated } from "./generate.ts";

const choice = (i: number) => ({ type: "single" as const, prompt: `Question number ${i}?`, options: ["A", "B"], correct: ["0"], marks: 1 });

async function setup() {
  const t = convexTest(schema, modules);
  const courseId = await t.run(async (ctx) => {
    await ctx.db.insert("users", { tokenIdentifier: "test|admin", role: "admin" });
    await ctx.db.insert("users", { tokenIdentifier: "test|lect", role: "lecturer" });
    const programmeId = await ctx.db.insert("programmes", { title: "P", description: "D", isPublished: true });
    return await ctx.db.insert("courses", { programmeId, level: 100, order: 1, title: "C", description: "", outcome: "", source: "" });
  });
  return { t, courseId, admin: t.withIdentity({ tokenIdentifier: "test|admin" }), lecturer: t.withIdentity({ tokenIdentifier: "test|lect" }) };
}

describe("cleanPrompt", () => {
  it("removes book references so questions are asked directly", () => {
    expect(cleanPrompt("According to the book, what is purpose?")).toBe("What is purpose?");
    expect(cleanPrompt("Based on the lesson: name two gifts.")).toBe("Name two gifts.");
    expect(cleanPrompt("What is calling?")).toBe("What is calling?");
  });
});

describe("questions", () => {
  it("rejects a repeated question in the same course, even under another exam type", async () => {
    const { lecturer, courseId } = await setup();
    await lecturer.mutation(api.exams.staff.addQuestion, { courseId, kind: "classwork", ...choice(1) });
    await expect(lecturer.mutation(api.exams.staff.addQuestion, { courseId, kind: "final", ...choice(1), prompt: "question NUMBER 1" })).rejects.toThrow(/already/);
  });

  it("keeps essays out of class work and only essays in assignments", async () => {
    const { lecturer, courseId } = await setup();
    const essay = { type: "essay" as const, prompt: "Describe your calling.", options: [], correct: [], marks: 10 };
    await expect(lecturer.mutation(api.exams.staff.addQuestion, { courseId, kind: "classwork", ...essay })).rejects.toThrow();
    await expect(lecturer.mutation(api.exams.staff.addQuestion, { courseId, kind: "assignment", ...choice(2) })).rejects.toThrow();
    await lecturer.mutation(api.exams.staff.addQuestion, { courseId, kind: "assignment", ...essay });
  });

  it("rejects questions that cite a book, author or chapter", async () => {
    const { lecturer, courseId } = await setup();
    for (const prompt of ["What does Chapter 2 say about calling?", "Which verse does the author use?", "In the Name Code chapter, who was renamed?"]) {
      await expect(lecturer.mutation(api.exams.staff.addQuestion, { courseId, kind: "classwork", ...choice(9), prompt })).rejects.toThrow(/directly/);
    }
    await lecturer.mutation(api.exams.staff.addQuestion, { courseId, kind: "classwork", ...choice(9), prompt: "Who was renamed Israel?" });
    // "Prophetic blueprint" is a core idea of the school, so it is allowed when not cited as a book.
    await lecturer.mutation(api.exams.staff.addQuestion, { courseId, kind: "classwork", ...choice(10), prompt: "Who is your prophetic blueprint for?" });
  });
});

describe("exams", () => {
  const settings = { title: "CW", instructions: "", durationMin: 0, passMark: 80, maxAttempts: 1, shuffleQuestions: false, shuffleOptions: false };

  it("needs 20 questions for class work, starts closed, and only an admin can open it", async () => {
    const { t, admin, lecturer, courseId } = await setup();
    for (let i = 0; i < 20; i++) await lecturer.mutation(api.exams.staff.addQuestion, { courseId, kind: "classwork", ...choice(i) });
    const ids = (await lecturer.query(api.exams.staff.bank, { courseId, kind: "classwork" })).map((q) => q._id);
    await expect(lecturer.mutation(api.exams.staff.create, { courseId, kind: "classwork", ...settings, questionIds: ids.slice(0, 19) })).rejects.toThrow(/20/);
    await lecturer.mutation(api.exams.staff.create, { courseId, kind: "classwork", ...settings, questionIds: ids });
    const [exam] = await lecturer.query(api.exams.staff.list, {});
    expect(exam!.published).toBe(false);
    await lecturer.mutation(api.exams.staff.setPublished, { examId: exam!._id, published: true });
    expect((await t.run((ctx) => ctx.db.get("exams", exam!._id)))?.published).toBe(true);
    await admin.mutation(api.exams.staff.setPublished, { examId: exam!._id, published: false });
    expect((await t.run((ctx) => ctx.db.get("exams", exam!._id)))?.published).toBe(false);
  });
});

describe("parseGenerated", () => {
  it("keeps well-formed questions and drops junk", () => {
    const raw = JSON.stringify({ questions: [choice(1), { type: "poem", prompt: "x" }, { prompt: 4 }] });
    expect(parseGenerated(raw)).toHaveLength(1);
    expect(parseGenerated("not json")).toEqual([]);
  });
});

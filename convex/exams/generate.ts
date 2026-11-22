import { ConvexError, v } from "convex/values";
import { action, internalQuery } from "../_generated/server";
import { internal } from "../_generated/api";
import type { QueryCtx } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";
import { getViewer, isStaffRole } from "../lib/auth.ts";
import { lessonHasContent } from "../lib/lessons.ts";
import { examKindValidator } from "../schema.ts";
import { EXAM_KINDS, type ExamKind } from "../lib/examKinds.ts";
import type { QuestionInput } from "./staff.ts";
import { aiJsonHeaders, aiModels, chatCompletionsUrl } from "../lib/ai.ts";

const MAX_MATERIAL = 24_000;
const HOW_MANY: Record<ExamKind, number> = { classwork: 20, assignment: 3, final: 15 };

type Material = { staffId: Doc<"users">["_id"] | null; courseTitle: string; text: string; avoid: string[] };
type Gathered = { text: string; avoid: string[] };

// What one course teaches: its lessons' goals and notes, plus passages from the uploaded books.
// Coded courses search the books once per lesson so every lesson is covered, not just the course title.
async function gatherCourse(ctx: QueryCtx, course: Doc<"courses">, budget: number, wide: boolean): Promise<Gathered> {
  const live = new Set<string>(
    (await ctx.db.query("knowledgeSources").withIndex("by_status", (q) => q.eq("status", "indexed")).take(50)).map((s) => s._id),
  );
  const search = async (text: string, n: number) =>
    live.size
      ? (await ctx.db.query("knowledgeChunks").withSearchIndex("search_text", (q) => q.search("text", text.slice(0, 300))).take(n))
          .filter((h) => live.has(h.sourceId))
          .map((h) => h.text)
      : [];
  const lessons = await ctx.db.query("lessons").withIndex("by_course", (q) => q.eq("courseId", course._id)).take(60);
  const taught = lessons.filter((l) => lessonHasContent(l.body)).map((l) => `${l.title}: ${l.body}`);
  const units = (await ctx.db.query("units").withIndex("by_course", (q) => q.eq("courseId", course._id)).take(20)).sort((a, b) => a.order - b.order);
  const parts = [`## ${course.code ? course.code + " " : ""}${course.title}`, `Goal: ${course.outcome}`];
  if (units.length) {
    const perUnit = Math.floor(budget / units.length);
    for (const u of units) {
      const reading = await search(`${u.title} ${u.learn}`, wide ? 1 : 3);
      // Unapproved verses are left out so questions never rest on them.
      const verses = u.scriptures.filter((s) => !s.pending).map((s) => s.ref).join("; ");
      parts.push(`### ${u.code} ${u.title}\nLearn: ${u.learn}\nKey scriptures: ${verses}\n${reading.join("\n")}`.slice(0, perUnit));
    }
  } else {
    parts.push((await search(`${course.title} ${course.outcome}`, wide ? 3 : 8)).join("\n"));
  }
  parts.push(...taught);
  const existing = await ctx.db.query("questionBank").withIndex("by_course", (q) => q.eq("courseId", course._id)).take(300);
  return { text: parts.join("\n").slice(0, budget), avoid: existing.map((q) => q.prompt) };
}

// Final exams cover a whole phase when the course has a code, otherwise the whole programme.
async function finalScope(ctx: QueryCtx, course: Doc<"courses">) {
  const all = await ctx.db.query("courses").withIndex("by_programme", (q) => q.eq("programmeId", course.programmeId)).take(100);
  return all.filter((c) => c.section !== "archive" && (course.code ? c.level === course.level && c.code : true));
}

export async function gatherMaterial(ctx: QueryCtx, course: Doc<"courses">, kind: ExamKind): Promise<Gathered> {
  const scope = kind === "final" ? await finalScope(ctx, course) : [course];
  const budget = Math.floor(MAX_MATERIAL / scope.length);
  const out: Gathered = { text: "", avoid: [] };
  for (const c of scope) {
    const g = await gatherCourse(ctx, c, budget, kind === "final");
    out.text += g.text + "\n\n";
    out.avoid.push(...g.avoid);
  }
  return { text: out.text, avoid: out.avoid.slice(-80) };
}

// Gathers what was taught for the signed-in lecturer.
export const material = internalQuery({
  args: { courseId: v.id("courses"), kind: examKindValidator },
  handler: async (ctx, args): Promise<Material> => {
    const viewer = await getViewer(ctx);
    const staffId = viewer && isStaffRole(viewer.role) ? viewer._id : null;
    const course = await ctx.db.get("courses", args.courseId);
    if (!course) return { staffId, courseTitle: "", text: "", avoid: [] };
    const g = await gatherMaterial(ctx, course, args.kind);
    return { staffId, courseTitle: course.title, ...g };
  },
});

function instructionsFor(kind: ExamKind, n: number): string {
  if (kind === "assignment") {
    return `Write ${n} assignment questions. Each must be type "essay" and ask the student to apply what was taught to their own life, calling or community. At least one should suit a small group (for example "In your group, ..."). Marks 10 to 20 each. options and correct must be empty arrays.`;
  }
  const mix =
    kind === "classwork"
      ? `Mix: about 12 "single", 3 "multi", 3 "truefalse", 2 "short". No essays. 1 mark each (2 for multi).`
      : `Mix across all the courses: about 8 "single", 2 "multi", 2 "truefalse", 1 "short", 2 "essay". Choice questions 1 to 2 marks, essays 10 marks.`;
  return `Write ${n} ${kind === "final" ? "final exam" : "class work"} questions. ${mix}`;
}

const SYSTEM = `You write exam questions for School of Purpose, a Christian purpose-discovery school.
Rules:
- Base every question only on the teaching material given.
- Ask questions directly. NEVER say "according to the book", "the author says", "in the lesson", "in chapter", or name any book, author, chapter or page.
- Each question must be different from the existing ones listed. Covering the same idea is allowed only if it is worded differently and asks it a new way.
- Clear, simple English. One idea per question.
- "single": 4 options, correct = ["<index of the right option, 0-based>"]
- "multi": 4 or 5 options, correct = indexes of all right options
- "truefalse": options ["True","False"], correct ["0"] for true or ["1"] for false
- "short": options [], correct = 1 to 3 accepted one- or two-word answers
- "essay": options [], correct []
Reply with JSON only: {"questions":[{"type":"single","prompt":"...","options":["..."],"correct":["0"],"marks":1}]}`;

const TYPES = new Set(["single", "multi", "truefalse", "short", "essay"]);

// Keeps only well-formed questions from the model's reply.
export function parseGenerated(raw: string): QuestionInput[] {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  const list = (data as { questions?: unknown }).questions;
  if (!Array.isArray(list)) return [];
  const strings = (x: unknown) => (Array.isArray(x) ? x.map((s) => String(s)) : []);
  return list.flatMap((q: unknown) => {
    if (!q || typeof q !== "object") return [];
    const r = q as Record<string, unknown>;
    if (typeof r.type !== "string" || !TYPES.has(r.type) || typeof r.prompt !== "string") return [];
    return [{
      type: r.type as QuestionInput["type"],
      prompt: r.prompt,
      options: strings(r.options),
      correct: strings(r.correct),
      marks: typeof r.marks === "number" && r.marks > 0 ? Math.min(Math.round(r.marks), 100) : 1,
    }];
  });
}

type GatewayResponse = { choices?: { message?: { content?: string | null } }[] };

// One call to the AI writer. Returns only well-formed questions of the types this kind allows.
export async function writeQuestions(kind: ExamKind, material: string, avoid: string[]): Promise<QuestionInput[]> {
  const res = await fetch(chatCompletionsUrl(), {
    method: "POST",
    headers: aiJsonHeaders(),
    body: JSON.stringify({
      model: aiModels.chat(),
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM },
        {
          role: "user",
          content: `${instructionsFor(kind, HOW_MANY[kind])}\n\nExisting questions to avoid:\n${avoid.map((a) => "- " + a).join("\n") || "(none)"}\n\nTeaching material:\n${material}`,
        },
      ],
    }),
  });
  if (!res.ok) throw new ConvexError({ code: "EXTERNAL_SERVICE_ERROR", message: "The question writer is unavailable right now. Please try again." });
  const data = (await res.json()) as GatewayResponse;
  return parseGenerated(data.choices?.[0]?.message?.content ?? "").filter((q) => EXAM_KINDS[kind].types.includes(q.type));
}

export const generate = action({
  args: { courseId: v.id("courses"), kind: examKindValidator },
  handler: async (ctx, args): Promise<{ added: number; skipped: number }> => {
    const m = await ctx.runQuery(internal.exams.generate.material, args);
    if (!m.staffId) throw new ConvexError({ code: "FORBIDDEN", message: "Staff access required" });
    if (!m.courseTitle) throw new ConvexError({ code: "NOT_FOUND", message: "Course not found" });
    if (m.text.replace(/^#+.*$|^Goal:.*$/gm, "").trim().length < 200) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "There is not enough lesson content or uploaded material for this course yet. Add lesson content or upload books in the Knowledge tab first." });
    }
    const questions = await writeQuestions(args.kind, m.text, m.avoid);
    if (questions.length === 0) throw new ConvexError({ code: "EXTERNAL_SERVICE_ERROR", message: "No usable questions came back. Please try again." });
    const r = await ctx.runMutation(internal.exams.staff.saveGenerated, { courseId: args.courseId, kind: args.kind, authorId: m.staffId, questions });
    return { added: r.added, skipped: r.skipped };
  },
});

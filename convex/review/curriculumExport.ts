import { internalQuery } from "../_generated/server";

// Read-only export of course content for reviewing exams against lesson notes.
// No student data: courses, lesson notes, exams, questions (with answer keys) and class work.
export const run = internalQuery({
  args: {},
  handler: async (ctx) => {
    const courses = await ctx.db.query("courses").collect();
    const out = [];
    for (const c of courses.sort((a, b) => a.level - b.level || a.order - b.order)) {
      const lessons = (await ctx.db.query("lessons").withIndex("by_course", (q) => q.eq("courseId", c._id)).collect()).sort((a, b) => a.order - b.order);
      const exams = await ctx.db.query("exams").withIndex("by_course", (q) => q.eq("courseId", c._id)).collect();
      const bank = await ctx.db.query("questionBank").withIndex("by_course", (q) => q.eq("courseId", c._id)).collect();
      const assessments = await ctx.db.query("assessments").withIndex("by_course", (q) => q.eq("courseId", c._id)).collect();
      out.push({
        id: c._id, code: c.code, level: c.level, order: c.order, title: c.title, draft: c.draft ?? false, programmeId: c.programmeId,
        lessons: lessons.map((l) => ({ id: l._id, title: l.title, kind: l.kind, draft: l.draft ?? false, body: l.body, hasMedia: !!l.mediaUrl })),
        exams: exams.map((e) => ({ id: e._id, title: e.title, kind: e.kind, published: e.published, passMark: e.passMark, maxAttempts: e.maxAttempts, durationMin: e.durationMin, shuffleQuestions: e.shuffleQuestions, shuffleOptions: e.shuffleOptions, questionIds: e.questionIds })),
        questions: bank.map((q) => ({ id: q._id, type: q.type, bucket: q.bucket, origin: q.origin, prompt: q.prompt, options: q.options, correct: q.correct, marks: q.marks })),
        assessments: assessments.map((a) => ({ id: a._id, title: a.title, kind: a.kind, passMark: a.passMark, instructions: a.instructions, questions: a.questions })),
      });
    }
    return JSON.stringify(out);
  },
});

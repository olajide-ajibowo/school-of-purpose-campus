import { ConvexError } from "convex/values";
import { internalMutation, mutation } from "./_generated/server";
import { requireAdmin } from "./lib/auth.ts";
import { LESSON_PLACEHOLDER } from "./lib/lessons.ts";
import type { Doc } from "./_generated/dataModel";

type CourseSeed = Pick<
  Doc<"courses">,
  "level" | "title" | "description" | "outcome" | "source"
>;

// Course containers come from the school's published curriculum outline.
// Lesson content is deliberately left for the school to write.
const COURSES: CourseSeed[] = [
  { level: 100, title: "Purpose Foundations: Purpose, Calling, Assignment", source: "Prophetic Blueprint ch. 1-3", outcome: "Student can distinguish purpose, calling and assignment", description: "Foundation course on purpose, calling and assignment." },
  { level: 100, title: "Look Up: Pursuing God First", source: "Everybody Is Born Pregnant; Blueprint ch. 14", outcome: "Student has a personal pursuit plan", description: "Pursuing God first." },
  { level: 100, title: "Studying the Bible for Purpose", source: "Bible", outcome: "Student can mirror a Bible character to their own life", description: "Reading scripture with purpose in view." },
  { level: 200, title: "Look Within: Pain, Encounters and Memory", source: "Formed in Brokenness; Blueprint ch. 7", outcome: "Student records encounters and repeated-pain patterns", description: "Looking within." },
  { level: 200, title: "Talents and Spiritual Gifts: Trace, Train, Trade", source: "Blueprint ch. 4-5", outcome: "Talents and gifts documented", description: "Trace, train and trade your talents and gifts." },
  { level: 200, title: "Destiny Warnings and Consecration; Timelines", source: "Blueprint ch. 6, 8", outcome: "Warnings and dated timelines documented", description: "Warnings, consecration and timelines." },
  { level: 300, title: "Re-Engineering Routines: Audit and Rebuild", source: "Re-Engineering Routines", outcome: "A routine audit and the first 28 days of a 12-week rebuild", description: "Audit and rebuild your routines." },
  { level: 300, title: "Tribe, Prophetic Anatomy, Name Code, Destiny Helpers", source: "Blueprint ch. 9-11, 13", outcome: "Full blueprint drafted", description: "Completing the blueprint." },
  { level: 400, title: "Marriage Blueprint (8 weeks)", source: "School of Purpose", outcome: "Couple-ready or single-ready marriage plan", description: "Eight-week marriage blueprint." },
  { level: 400, title: "Look Around You: Target Audience and Launch", source: "Blueprint ch. 12, 14", outcome: "Target audience and 12-month plan defined", description: "Target audience and launch." },
  { level: 400, title: "Capstone: Blueprint Defence", source: "All", outcome: "Final portfolio presented and signed off", description: "Final portfolio and defence." },
];

const LESSON_SHAPE = [
  { title: "Overview", kind: "reading" as const },
  { title: "Teaching", kind: "flowchart" as const },
  { title: "Scripture lab", kind: "scripture" as const },
  { title: "Worksheet entry", kind: "worksheet" as const },
  { title: "Prayer and commitment", kind: "reflection" as const },
];

export const seedCurriculum = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const existing = await ctx.db.query("programmes").first();
    if (existing) {
      throw new ConvexError({
        code: "CONFLICT",
        message: "A programme already exists",
      });
    }
    const programmeId = await ctx.db.insert("programmes", {
      title: "School of Purpose Programme",
      description:
        "A structured journey from foundation to deployment that ends with your completed Prophetic Blueprint and a certificate.",
      isPublished: true,
    });
    for (const [i, c] of COURSES.entries()) {
      const courseId = await ctx.db.insert("courses", {
        ...c,
        programmeId,
        order: i + 1,
      });
      // One starter module per course, following the standard lesson shape.
      for (const [j, shape] of LESSON_SHAPE.entries()) {
        await ctx.db.insert("lessons", {
          courseId,
          order: j + 1,
          title: shape.title,
          kind: shape.kind,
          body: LESSON_PLACEHOLDER,
        });
      }
    }
    const start = new Date();
    const end = new Date(Date.now() + 1000 * 3600 * 24 * 180);
    await ctx.db.insert("cohorts", {
      programmeId,
      name: "Pilot Cohort",
      startDate: start.toISOString().slice(0, 10),
      endDate: end.toISOString().slice(0, 10),
      capacity: 50,
      isOpen: true,
    });
    return null;
  },
});

// One-off rename of the seeded "Hook story" lessons. Bounded: a lesson table this size fits one run.
export const renameHookStory = internalMutation({
  args: {},
  handler: async (ctx) => {
    const lessons = await ctx.db.query("lessons").take(2000);
    let renamed = 0;
    for (const l of lessons) {
      if (l.title.trim().toLowerCase() === "hook story") {
        await ctx.db.patch("lessons", l._id, { title: "Overview" });
        renamed++;
      }
    }
    return renamed;
  },
});

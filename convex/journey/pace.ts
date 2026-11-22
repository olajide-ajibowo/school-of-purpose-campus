import { query } from "../_generated/server";
import { getViewer } from "../lib/auth.ts";
import { PACE } from "../lib/journey.ts";
import { codedProgress, cohortStartDate } from "../lib/progressCodes.ts";

// Programme-wide pace: lessons done out of 73, and where the student should be at 2 lessons a week.
export const pace = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return null;
    const progress = await codedProgress(ctx, user._id);
    if (progress.length === 0) return null;
    const done = progress.reduce((n, c) => n + c.unitsDone, 0);
    const total = progress.reduce((n, c) => n + c.unitsTotal, 0);
    const startDate = await cohortStartDate(ctx, user._id, progress[0]!.programmeId);
    const next = progress.find((c) => !c.complete) ?? null;
    return {
      done,
      total,
      lessonsPerWeek: PACE.lessonsPerWeek,
      weeks: PACE.weeks,
      startDate,
      next: next ? { _id: next._id, code: next.code, title: next.title } : null,
    };
  },
});

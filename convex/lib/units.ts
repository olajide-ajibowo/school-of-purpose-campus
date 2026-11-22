import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { lessonHasContent } from "./lessons.ts";

// A curriculum lesson is studied as two items: the video, and the notes (reading or worksheet).
export async function unitItems(ctx: QueryCtx, unit: Doc<"units">) {
  const items = (await ctx.db.query("lessons").withIndex("by_course", (q) => q.eq("courseId", unit.courseId)).take(200)).filter(
    (l) => l.unitId === unit._id,
  );
  return { video: items.find((l) => l.kind === "video"), notes: items.find((l) => l.kind !== "video") };
}

// The three ticks on the uploads board, stored on the unit so the board never reads lesson bodies.
export async function refreshUnitFiles(ctx: MutationCtx, unitId: Id<"units"> | undefined) {
  if (!unitId) return;
  const unit = await ctx.db.get("units", unitId);
  if (!unit) return;
  const { video, notes } = await unitItems(ctx, unit);
  await ctx.db.patch("units", unit._id, {
    files: {
      video: Boolean(video?.mediaUrl),
      noteText: Boolean(notes && lessonHasContent(notes.body)),
      notePdf: Boolean(notes?.mediaUrl),
    },
  });
}

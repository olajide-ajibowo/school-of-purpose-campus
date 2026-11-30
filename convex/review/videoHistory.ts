// Read-only: who uploaded the lesson videos, when, and from which files.
import { internalQuery } from "../_generated/server.js";

export const run = internalQuery({
  args: {},
  handler: async (ctx) => {
    const batches = await ctx.db.query("uploadBatches").take(500);
    const versions = await ctx.db.query("uploadVersions").take(3000);
    const users = await Promise.all(batches.map((b) => ctx.db.get("users", b.authorId)));
    return {
      batches: batches.map((b, i) => ({ at: b.createdAt, by: users[i]?.role ?? "?", files: versions.filter((v) => v.batchId === b._id).length })),
      videos: versions.filter((v) => v.kind === "video").map((v) => `${v.createdAt.slice(0, 16)} ${v.code} ${v.fileName} ${Math.round(v.size / 1e6)}MB${v.undoneAt ? " (undone)" : ""}`).sort(),
      codes13: versions.filter((v) => v.code.startsWith("1.3")).map((v) => `${v.code} ${v.kind} ${v.fileName}`),
    };
  },
});

export const sampleUrls = internalQuery({
  args: {},
  handler: async (ctx): Promise<string[]> => {
    const units = (await ctx.db.query("units").take(2000)).filter((u) => ["1.2.1", "1.4.1", "1.1.1"].includes(u.code));
    const out: string[] = [];
    for (const u of units) {
      const ls = await ctx.db.query("lessons").withIndex("by_course", (q) => q.eq("courseId", u.courseId)).take(100);
      const vid = ls.find((l) => l.unitId === u._id && l.kind === "video" && l.mediaUrl);
      if (vid) out.push(`${u.code} ${vid.mediaUrl}`);
    }
    return out;
  },
});

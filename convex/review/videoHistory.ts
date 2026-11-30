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

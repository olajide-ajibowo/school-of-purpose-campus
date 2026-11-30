// One-off: copies library files still hosted on Hercules into the school's own storage, so they keep
// working after the Hercules plan is cancelled.
import { v } from "convex/values";
import { internalAction, internalMutation, internalQuery } from "../_generated/server.js";
import { internal } from "../_generated/api.js";
import type { Id } from "../_generated/dataModel.js";

export const pending = internalQuery({
  args: {},
  handler: async (ctx): Promise<{ id: Id<"resources">; title: string; url: string }[]> => (await ctx.db.query("resources").take(1000)).filter((r) => r.url && /hercules/i.test(r.url)).map((r) => ({ id: r._id, title: r.title, url: r.url! })),
});

export const attach = internalMutation({
  args: { id: v.id("resources"), storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    await ctx.db.patch("resources", args.id, { storageId: args.storageId, url: undefined });
  },
});

export const run = internalAction({
  args: {},
  handler: async (ctx): Promise<string[]> => {
    const rows = await ctx.runQuery(internal.review.moveHerculesFiles.pending, {});
    const out: string[] = [];
    for (const r of rows) {
      try {
        const res = await fetch(r.url);
        if (!res.ok) { out.push(`${r.title}: download failed ${res.status}`); continue; }
        const blob = await res.blob();
        const storageId = await ctx.storage.store(blob);
        await ctx.runMutation(internal.review.moveHerculesFiles.attach, { id: r.id, storageId });
        out.push(`${r.title}: moved (${Math.round(blob.size / 1024)} KB, ${blob.type})`);
      } catch (e) {
        out.push(`${r.title}: ${String(e).slice(0, 120)}`);
      }
    }
    return out;
  },
});

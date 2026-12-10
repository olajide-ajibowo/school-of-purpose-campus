import { v } from "convex/values";
import { internalMutation } from "../_generated/server";

// Deletes storage files by id. The list is worked out offline from a full
// snapshot export: only files that no table points to (or that only the
// upload undo history points to) are passed in.
export const deleteFiles = internalMutation({
  args: { ids: v.array(v.id("_storage")) },
  handler: async (ctx, { ids }) => {
    let deleted = 0;
    for (const id of ids) {
      const meta = await ctx.db.system.get(id);
      if (!meta) continue;
      await ctx.storage.delete(id);
      deleted++;
    }
    return { deleted };
  },
});

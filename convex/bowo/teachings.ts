import { query } from "../_generated/server";
import { getViewer, isStaffRole } from "../lib/auth.ts";
import { courseIsLive } from "../lib/visibility.ts";

// Course titles only, so the Teachings page can point to lessons that really exist.
export const courses = query({
  args: {},
  handler: async (ctx) => {
    const me = await getViewer(ctx);
    if (!me) return [];
    const rows = await ctx.db.query("courses").take(300);
    const staff = isStaffRole(me.role);
    return rows.filter((c) => staff || courseIsLive(c)).map((c) => ({ _id: c._id, title: c.title, level: c.level }));
  },
});

import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getViewer, requireViewer } from "./lib/auth.ts";

const gameValidator = v.union(v.literal("tictactoe"), v.literal("quiz"), v.literal("word"), v.literal("memory"), v.literal("racer"), v.literal("city"));

// Memory counts moves and the racer counts seconds, so lower is better. Everything else counts points or wins.
const LOWER_IS_BETTER = new Set(["memory", "racer"]);

export const myBests = query({
  args: {},
  handler: async (ctx) => {
    const me = await getViewer(ctx);
    if (!me) return [];
    const rows = await ctx.db.query("gameScores").withIndex("by_user_and_game", (q) => q.eq("userId", me._id)).take(10);
    return rows.map((r) => ({ game: r.game, best: r.best, plays: r.plays }));
  },
});

export const record = mutation({
  args: { game: gameValidator, score: v.number() },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    if (!Number.isInteger(args.score) || args.score < 0 || args.score > (args.game === "racer" || args.game === "city" ? 100000 : 1000)) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Invalid score" });
    }
    const row = await ctx.db.query("gameScores").withIndex("by_user_and_game", (q) => q.eq("userId", me._id).eq("game", args.game)).unique();
    if (!row) {
      await ctx.db.insert("gameScores", { userId: me._id, game: args.game, best: args.score, plays: 1 });
      return null;
    }
    const better = LOWER_IS_BETTER.has(args.game) ? args.score < row.best : args.score > row.best;
    await ctx.db.patch("gameScores", row._id, { best: better ? args.score : row.best, plays: row.plays + 1 });
    return null;
  },
});

// Fastest racer times (stored in hundredths of a second). Names only, no emails.
export const racerLeaderboard = query({
  args: {},
  handler: async (ctx) => {
    await requireViewer(ctx);
    const rows = await ctx.db
      .query("gameScores")
      .withIndex("by_game_and_best", (q) => q.eq("game", "racer"))
      .order("asc")
      .take(10);
    return await Promise.all(
      rows.map(async (r) => ({
        _id: r._id,
        best: r.best,
        name: (await ctx.db.get("users", r.userId))?.name ?? "Student",
      })),
    );
  },
});

// Highest Purpose City scores. Names only, no emails.
export const cityLeaderboard = query({
  args: {},
  handler: async (ctx) => {
    await requireViewer(ctx);
    const rows = await ctx.db
      .query("gameScores")
      .withIndex("by_game_and_best", (q) => q.eq("game", "city"))
      .order("desc")
      .take(10);
    return await Promise.all(
      rows.map(async (r) => ({ _id: r._id, best: r.best, name: (await ctx.db.get("users", r.userId))?.name ?? "Student" })),
    );
  },
});

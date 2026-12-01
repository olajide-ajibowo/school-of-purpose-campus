// One-off content fixes the owner asked for (30 Nov 2026).
import { v } from "convex/values";
import { internalMutation, internalQuery } from "../_generated/server.js";

export const pendingVerses = internalQuery({
  args: {},
  handler: async (ctx) => {
    const units = await ctx.db.query("units").take(2000);
    return units
      .filter((u) => u.scriptures.some((s) => s.pending))
      .map((u) => ({ code: u.code, title: u.title, learn: u.learn.slice(0, 300), all: u.scriptures.map((s) => (s.pending ? `${s.ref} (PENDING)` : s.ref)) }));
  },
});

// Approves every pending verse except those listed in `keepPending` ("code|ref").
export const approveVerses = internalMutation({
  args: { keepPending: v.array(v.string()) },
  handler: async (ctx, args) => {
    const units = await ctx.db.query("units").take(2000);
    const out: string[] = [];
    for (const u of units.filter((x) => x.scriptures.some((s) => s.pending))) {
      const scriptures = u.scriptures.map((s) => (s.pending && !args.keepPending.includes(`${u.code}|${s.ref}`) ? (out.push(`${u.code} ${s.ref}`), { ...s, pending: false }) : s));
      await ctx.db.patch("units", u._id, { scriptures });
    }
    return out;
  },
});

// Hides a course from students (keeps everything for later).
export const hideCourse = internalMutation({
  args: { titleStartsWith: v.string() },
  handler: async (ctx, args) => {
    const hits = (await ctx.db.query("courses").take(500)).filter((c) => c.title.startsWith(args.titleStartsWith));
    for (const c of hits) await ctx.db.patch("courses", c._id, { draft: true });
    return hits.map((c) => c.title);
  },
});

export const renameCourse = internalMutation({
  args: { from: v.string(), to: v.string() },
  handler: async (ctx, args) => {
    const hits = (await ctx.db.query("courses").take(500)).filter((c) => c.title === args.from);
    for (const c of hits) await ctx.db.patch("courses", c._id, { title: args.to });
    return hits.length;
  },
});

export const setCertificateFeeByTitle = internalMutation({
  args: { title: v.string(), ngn: v.number(), usd: v.number() },
  handler: async (ctx, args) => {
    const hits = (await ctx.db.query("programmes").take(50)).filter((p) => p.title === args.title);
    for (const p of hits) await ctx.db.patch("programmes", p._id, { certificateFee: { ngn: args.ngn, usd: args.usd } });
    return hits.map((p) => p.title);
  },
});

export const renameProgramme = internalMutation({
  args: { from: v.string(), to: v.string() },
  handler: async (ctx, args) => {
    const hits = (await ctx.db.query("programmes").take(100)).filter((p) => p.title === args.from);
    for (const p of hits) await ctx.db.patch("programmes", p._id, { title: args.to });
    return hits.length;
  },
});

import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { requireAdmin } from "../lib/auth.ts";
import { pricingOf } from "../lib/access.ts";
import { DEFAULT_PRICING, pricingProblem, type Pricing } from "../lib/pricing.ts";

// Staff: the school's programmes in one place. The School of Purpose Programme is free;
// specialised programmes can carry a fee. Pricing details live in Pricing; this is the overview.

const bad = (message: string) => new ConvexError({ code: "BAD_REQUEST", message });

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const all = await ctx.db.query("programmes").take(100);
    const now = new Date().toISOString().slice(0, 10);
    return await Promise.all(all.map(async (p) => {
      const courses = (await ctx.db.query("courses").withIndex("by_programme", (q) => q.eq("programmeId", p._id)).take(200)).filter((c) => !c.draft);
      const cohorts = await ctx.db.query("cohorts").withIndex("by_programme", (q) => q.eq("programmeId", p._id)).take(100);
      let students = 0;
      for (const c of cohorts) {
        students += (await ctx.db.query("enrolments").withIndex("by_cohort", (q) => q.eq("cohortId", c._id)).take(2000)).filter((e) => e.status === "active").length;
      }
      const pricing = pricingOf(p);
      return {
        _id: p._id,
        title: p.title,
        description: p.description,
        isPublished: p.isPublished,
        archived: p.archived === true,
        accessType: pricing.accessType,
        priceNgn: pricing.priceNgn,
        priceUsd: pricing.priceUsd ?? null,
        durationWeeks: pricing.durationWeeks,
        courses: courses.length,
        cohorts: cohorts.length,
        openCohorts: cohorts.filter((c) => c.isOpen && c.endDate >= now).length,
        students,
      };
    }));
  },
});

export const create = mutation({
  args: {
    title: v.string(),
    description: v.string(),
    paid: v.boolean(),
    // Whole naira; stored in kobo like every other price.
    priceNaira: v.optional(v.number()),
    durationWeeks: v.number(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const title = args.title.trim().slice(0, 120);
    const description = args.description.trim().slice(0, 2000);
    if (!title) throw bad("Give the programme a name.");
    if (!description) throw bad("Add a short description. Students see it on the Admissions page.");
    const existing = await ctx.db.query("programmes").take(100);
    if (existing.some((p) => !p.archived && p.title.trim().toLowerCase() === title.toLowerCase())) throw bad("A programme with this name already exists.");
    if (!(Number.isInteger(args.durationWeeks) && args.durationWeeks >= 1 && args.durationWeeks <= 104)) throw bad("Length must be 1 to 104 weeks.");
    let pricing: Pricing = { ...DEFAULT_PRICING, durationWeeks: args.durationWeeks };
    if (args.paid) {
      const naira = args.priceNaira ?? 0;
      if (!(naira >= 100)) throw bad("Enter the fee in naira (at least ₦100).");
      pricing = { ...pricing, accessType: "paid", priceNgn: Math.round(naira * 100) };
    }
    const problem = pricingProblem(pricing);
    if (problem) throw bad(problem);
    // New programmes start hidden, so staff can add courses and an intake before students see them.
    return await ctx.db.insert("programmes", { title, description, isPublished: false, pricing });
  },
});

export const update = mutation({
  args: { programmeId: v.id("programmes"), title: v.string(), description: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const title = args.title.trim().slice(0, 120);
    const description = args.description.trim().slice(0, 2000);
    if (!title || !description) throw bad("A programme needs a name and a description.");
    await ctx.db.patch("programmes", args.programmeId, { title, description });
    return null;
  },
});

// Archiving hides a programme everywhere but keeps its records. Students already in it keep their place.
export const setArchived = mutation({
  args: { programmeId: v.id("programmes"), archived: v.boolean() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const p = await ctx.db.get("programmes", args.programmeId);
    if (!p) throw new ConvexError({ code: "NOT_FOUND", message: "Programme not found" });
    if (args.archived) {
      const cohorts = await ctx.db.query("cohorts").withIndex("by_programme", (q) => q.eq("programmeId", p._id)).take(100);
      for (const c of cohorts) if (c.isOpen) await ctx.db.patch("cohorts", c._id, { isOpen: false });
    }
    await ctx.db.patch("programmes", p._id, { archived: args.archived, ...(args.archived ? { isPublished: false } : {}) });
    return null;
  },
});

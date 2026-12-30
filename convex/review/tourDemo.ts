// The demo student used only to film the website tour, so no real student's details appear on screen.
// setup creates (or refreshes) "Ada Demo" with an admitted place in the January cohort; session signs
// the recorder in as Ada; remove deletes everything about Ada afterwards. All are internal: only the
// school's deploy key can run them.
import { v } from "convex/values";
import { internalAction, internalMutation, internalQuery } from "../_generated/server.js";
import { internal } from "../_generated/api.js";
import type { Id } from "../_generated/dataModel.js";
import type { MutationCtx } from "../_generated/server.js";

// Clears what Ada did while filming (lesson progress, BOWO chats, BOWO consent), so each recording starts fresh.
async function clearActivity(ctx: MutationCtx, userId: Id<"users">) {
  let n = 0;
  for (const p of await ctx.db.query("lessonProgress").withIndex("by_user", (q) => q.eq("userId", userId)).collect()) { await ctx.db.delete("lessonProgress", p._id); n++; }
  for (const c of await ctx.db.query("bowoConversations").withIndex("by_user_and_updatedAt", (q) => q.eq("userId", userId)).collect()) {
    for (const m of await ctx.db.query("bowoMessages").withIndex("by_conversation", (q) => q.eq("conversationId", c._id)).collect()) { await ctx.db.delete("bowoMessages", m._id); n++; }
    await ctx.db.delete("bowoConversations", c._id); n++;
  }
  await ctx.db.patch("users", userId, { bowoConsentAt: undefined });
  return n;
}
export const DEMO_EMAIL = "tour-demo@schoolofpurposeglobal.com";

export const find = internalQuery({
  args: {},
  handler: async (ctx) => (await ctx.db.query("users").withIndex("email", (q) => q.eq("email", DEMO_EMAIL)).first())?._id ?? null,
});

export const setup = internalMutation({
  args: { cohortName: v.optional(v.string()) },
  handler: async (ctx, args): Promise<{ userId: Id<"users">; cohort: string }> => {
    const now = new Date().toISOString();
    const cohorts = await ctx.db.query("cohorts").take(200);
    const cohort =
      cohorts.find((c) => args.cohortName && c.name === args.cohortName) ??
      cohorts.filter((c) => c.isOpen && c.startDate >= "2027-01-01").sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
    if (!cohort) throw new Error("No open January cohort found");
    let userId = (await ctx.db.query("users").withIndex("email", (q) => q.eq("email", DEMO_EMAIL)).first())?._id;
    const profile = {
      name: "Ada Demo", displayName: "Ada", email: DEMO_EMAIL, role: "student" as const, emailVerificationTime: Date.now(),
      country: "Nigeria", termsAcceptedAt: now, onboardedAt: now, tourSeenAt: now, admittedTourSeenAt: now,
    };
    if (userId) await ctx.db.patch("users", userId, profile);
    else userId = await ctx.db.insert("users", profile);
    const apps = await ctx.db.query("admissionApplications").take(5000);
    if (!apps.some((a) => a.userId === userId && a.cohortId === cohort._id)) {
      await ctx.db.insert("admissionApplications", {
        userId, cohortId: cohort._id, programmeId: cohort.programmeId, fullName: "Ada Demo", email: DEMO_EMAIL,
        phone: "+2340000000000", whatsapp: "+2340000000000", country: "Nigeria", agreedAt: now, isAdult: true,
        status: "admitted", decidedAt: now, decidedByName: "Tour", admittedAt: now, admittedByName: "Tour",
      });
    }
    const enr = await ctx.db.query("enrolments").withIndex("by_user", (q) => q.eq("userId", userId!)).collect();
    if (!enr.some((e) => e.cohortId === cohort._id)) {
      await ctx.db.insert("enrolments", { userId, cohortId: cohort._id, programmeId: cohort.programmeId, status: "active" });
    }
    await clearActivity(ctx, userId);
    return { userId, cohort: cohort.name };
  },
});

// Returns a fresh sign-in for Ada (the same tokens the website keeps after a normal sign-in).
export const session = internalAction({
  args: {},
  handler: async (ctx): Promise<{ token: string; refreshToken: string }> => {
    const userId = await ctx.runQuery(internal.review.tourDemo.find, {});
    if (!userId) throw new Error("Run setup first");
    const res = (await ctx.runMutation(internal.auth.store, { args: { type: "signIn", userId, generateTokens: true } })) as {
      tokens?: { token: string; refreshToken: string } | null;
    };
    if (!res.tokens) throw new Error("No tokens");
    return res.tokens;
  },
});

// Deletes Ada and every row that belongs to her.
export const remove = internalMutation({
  args: {},
  handler: async (ctx) => {
    const user = await ctx.db.query("users").withIndex("email", (q) => q.eq("email", DEMO_EMAIL)).first();
    if (!user) return { removed: 0 };
    let n = await clearActivity(ctx, user._id);
    for (const e of await ctx.db.query("enrolments").withIndex("by_user", (q) => q.eq("userId", user._id)).collect()) { await ctx.db.delete("enrolments", e._id); n++; }
    for (const a of (await ctx.db.query("admissionApplications").take(5000)).filter((a) => a.userId === user._id)) { await ctx.db.delete("admissionApplications", a._id); n++; }
    for (const s of (await ctx.db.query("authSessions").take(10000)).filter((s) => s.userId === user._id)) { await ctx.db.delete("authSessions", s._id); n++; }
    await ctx.db.delete("users", user._id);
    return { removed: n + 1 };
  },
});

import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getViewer, requireAdmin, requireViewer } from "./lib/auth.ts";
import { roleValidator } from "./schema.ts";

// Runs when someone enters the campus after signing in. Gives a new account its role.
export const updateCurrentUser = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) {
      throw new ConvexError({
        code: "UNAUTHENTICATED",
        message: "User not logged in",
      });
    }
    if (!user.role) {
      // The very first person ever to sign in becomes the school owner.
      const owner = await ctx.db.query("users").filter((q) => q.eq(q.field("role"), "owner")).first();
      await ctx.db.patch("users", user._id, { role: owner === null ? "owner" : "student" });
    }
    return user._id;
  },
});

export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    return await getViewer(ctx);
  },
});

export const listUsers = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.db.query("users").take(300);
  },
});

export const setRole = mutation({
  args: { userId: v.id("users"), role: roleValidator },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const target = await ctx.db.get("users", args.userId);
    if (!target) {
      throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });
    }
    if (target.role === "owner" && admin.role !== "owner") {
      throw new ConvexError({
        code: "FORBIDDEN",
        message: "Only the owner can change the owner's role",
      });
    }
    if (args.role === "owner" && admin.role !== "owner") {
      throw new ConvexError({
        code: "FORBIDDEN",
        message: "Only the owner can assign the owner role",
      });
    }
    await ctx.db.patch("users", args.userId, { role: args.role });
    return null;
  },
});

// Turns Chapel Leader access on or off for one person. Admins and owners only.
export const setChapelLeader = mutation({
  args: { userId: v.id("users"), on: v.boolean() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const target = await ctx.db.get("users", args.userId);
    if (!target) throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });
    await ctx.db.patch("users", args.userId, { chapelLeader: args.on });
    return null;
  },
});

// Current user plus a ready-to-show avatar link.
export const myProfile = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return null;
    const avatarUrl = user.avatarStorageId ? await ctx.storage.getUrl(user.avatarStorageId) : null;
    return { ...user, avatarUrl };
  },
});

export const generateAvatarUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireViewer(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

const clip = (t: string | undefined, max: number): string | undefined => {
  const x = t?.trim().slice(0, max);
  return x ? x : undefined;
};

// Saves the onboarding answers. Only the terms acceptance is required; role is never touched.
export const completeOnboarding = mutation({
  args: {
    termsAccepted: v.boolean(),
    name: v.optional(v.string()),
    displayName: v.optional(v.string()),
    avatarStorageId: v.optional(v.id("_storage")),
    country: v.optional(v.string()),
    interests: v.optional(v.array(v.string())),
    reason: v.optional(v.string()),
    goals: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    if (!args.termsAccepted && !user.termsAcceptedAt) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Please accept the Terms of Use and Privacy Policy to continue" });
    }
    const now = new Date().toISOString();
    if (args.avatarStorageId && user.avatarStorageId && args.avatarStorageId !== user.avatarStorageId) {
      await ctx.storage.delete(user.avatarStorageId);
    }
    await ctx.db.patch("users", user._id, {
      termsAcceptedAt: user.termsAcceptedAt ?? now,
      onboardedAt: now,
      name: clip(args.name, 80) ?? user.name,
      displayName: clip(args.displayName, 40),
      avatarStorageId: args.avatarStorageId ?? user.avatarStorageId,
      country: clip(args.country, 60),
      interests: args.interests?.slice(0, 12).map((i) => i.slice(0, 40)),
      reason: clip(args.reason, 500),
      goals: clip(args.goals, 1000),
    });
    return null;
  },
});

// Remembers that the "you're admitted" tour was finished or skipped.
export const markAdmittedTourSeen = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await requireViewer(ctx);
    if (!user.admittedTourSeenAt) await ctx.db.patch("users", user._id, { admittedTourSeenAt: new Date().toISOString() });
    return null;
  },
});

// Remembers that the welcome tour was finished or skipped, so it only shows once.
export const markTourSeen = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await requireViewer(ctx);
    if (!user.tourSeenAt) await ctx.db.patch("users", user._id, { tourSeenAt: new Date().toISOString() });
    return null;
  },
});

// Lets a signed-in person edit their own public profile. Role, email and sign-in details are never touched here.
export const updateProfile = mutation({
  args: {
    displayName: v.string(),
    bio: v.string(),
    country: v.string(),
    avatarStorageId: v.optional(v.id("_storage")),
    removeAvatar: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    const displayName = clip(args.displayName, 40);
    if (!displayName) throw new ConvexError({ code: "BAD_REQUEST", message: "Please enter a display name" });
    let avatarStorageId = user.avatarStorageId;
    if ((args.avatarStorageId || args.removeAvatar) && user.avatarStorageId && args.avatarStorageId !== user.avatarStorageId) {
      await ctx.storage.delete(user.avatarStorageId);
      avatarStorageId = undefined;
    }
    if (args.avatarStorageId) avatarStorageId = args.avatarStorageId;
    await ctx.db.patch("users", user._id, {
      displayName,
      bio: clip(args.bio, 300),
      country: clip(args.country, 60),
      avatarStorageId,
    });
    return null;
  },
});

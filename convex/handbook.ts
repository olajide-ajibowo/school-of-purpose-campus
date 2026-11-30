import { ConvexError, v } from "convex/values";
import { internalMutation, mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import type { Doc } from "./_generated/dataModel";
import { getViewer, isStaffRole, requireAdmin } from "./lib/auth.ts";
import { notify } from "./lib/notify.ts";

// The student handbook opens for staff and for students with final admission. Students the
// school placed in a class directly (no admission form) count as admitted too.
async function hasFinalAdmission(ctx: QueryCtx, user: Doc<"users">): Promise<boolean> {
  if (isStaffRole(user.role)) return true;
  const apps = await ctx.db.query("admissionApplications").withIndex("by_user_and_cohort", (q) => q.eq("userId", user._id)).collect();
  if (apps.some((a) => a.status === "admitted")) return true;
  const enrolments = await ctx.db.query("enrolments").withIndex("by_user", (q) => q.eq("userId", user._id)).collect();
  return enrolments.some((e) => e.status === "active" && !apps.some((a) => a.cohortId === e.cohortId));
}

// What the viewer sees: the handbook link, or why they cannot open it yet.
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return null;
    const row = await ctx.db.query("schoolSettings").first();
    const allowed = await hasFinalAdmission(ctx, user);
    if (!row?.handbookStorageId) return { status: "none" as const, allowed };
    if (!allowed) return { status: "locked" as const, allowed };
    const url = await ctx.storage.getUrl(row.handbookStorageId);
    if (!url) return { status: "none" as const, allowed };
    return { status: "ready" as const, allowed, url, fileName: row.handbookFileName ?? "Student handbook.pdf", updatedAt: row.handbookUpdatedAt ?? "" };
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

async function attach(ctx: MutationCtx, storageId: Id<"_storage">, fileName: string, tellStudents: boolean) {
  const meta = await ctx.db.system.get("_storage", storageId);
  if (!meta) throw new ConvexError({ code: "BAD_REQUEST", message: "The upload did not finish. Please try again." });
  if (meta.contentType && meta.contentType !== "application/pdf") {
    await ctx.storage.delete(storageId);
    throw new ConvexError({ code: "BAD_REQUEST", message: "Please upload the handbook as a PDF." });
  }
  const row = await ctx.db.query("schoolSettings").first();
  const fields = {
    handbookStorageId: storageId,
    handbookFileName: fileName.trim().slice(0, 120) || "Student handbook.pdf",
    handbookUpdatedAt: new Date().toISOString(),
  };
  if (row) {
    if (row.handbookStorageId && row.handbookStorageId !== storageId) await ctx.storage.delete(row.handbookStorageId);
    await ctx.db.patch("schoolSettings", row._id, fields);
  } else {
    await ctx.db.insert("schoolSettings", fields);
  }
  if (tellStudents) {
    const admitted = await ctx.db.query("admissionApplications").withIndex("by_status", (q) => q.eq("status", "admitted")).collect();
    const told = new Set<string>();
    for (const a of admitted) {
      if (told.has(a.userId)) continue;
      told.add(a.userId);
      await notify(ctx, a.userId, "reviews", "Student handbook", "The School of Purpose student handbook is ready. Open it from your Admissions page to read the school's rules, rhythms and what to expect.", "/admissions");
    }
  }
}

export const save = mutation({
  args: { storageId: v.id("_storage"), fileName: v.string(), tellStudents: v.boolean() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await attach(ctx, args.storageId, args.fileName, args.tellStudents);
    return null;
  },
});

// For the "Upload the student handbook" GitHub job, which sends the PDF from the repository.
export const internalUploadUrl = internalMutation({
  args: {},
  handler: async (ctx) => await ctx.storage.generateUploadUrl(),
});

export const internalAttach = internalMutation({
  args: { storageId: v.id("_storage"), fileName: v.string(), tellStudents: v.boolean() },
  handler: async (ctx, args) => {
    await attach(ctx, args.storageId, args.fileName, args.tellStudents);
    return null;
  },
});

export const remove = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const row = await ctx.db.query("schoolSettings").first();
    if (!row?.handbookStorageId) return null;
    await ctx.storage.delete(row.handbookStorageId);
    await ctx.db.patch("schoolSettings", row._id, { handbookStorageId: undefined, handbookFileName: undefined, handbookUpdatedAt: undefined });
    return null;
  },
});

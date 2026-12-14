import { v } from "convex/values";
import { internalMutation, internalQuery } from "../_generated/server";

// Everything the letter PDF and email need, read in one go for the sending action.
export const forSending = internalQuery({
  args: { letterId: v.id("admissionLetters") },
  handler: async (ctx, args) => {
    const l = await ctx.db.get("admissionLetters", args.letterId);
    if (!l) return null;
    return {
      ...l,
      signatureUrl: l.signatureId ? await ctx.storage.getUrl(l.signatureId) : null,
      stampUrl: l.stampId ? await ctx.storage.getUrl(l.stampId) : null,
      existingPdfUrl: l.pdfId ? await ctx.storage.getUrl(l.pdfId) : null,
      hasHandbook: !!(await ctx.db.query("schoolSettings").first())?.handbookStorageId,
    };
  },
});

export const saveResult = internalMutation({
  args: {
    letterId: v.id("admissionLetters"),
    pdfId: v.optional(v.id("_storage")),
    emailedAt: v.optional(v.string()),
    emailError: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const l = await ctx.db.get("admissionLetters", args.letterId);
    if (!l) return null;
    await ctx.db.patch("admissionLetters", l._id, {
      ...(args.pdfId ? { pdfId: args.pdfId } : {}),
      emailedAt: args.emailedAt ?? l.emailedAt,
      emailError: args.emailError,
    });
    return null;
  },
});

export const allIds = internalQuery({
  args: {},
  handler: async (ctx) => (await ctx.db.query("admissionLetters").take(500)).map((l) => l._id),
});

// Letters that never reached the student (email failed or was never sent).
export const unsent = internalQuery({
  args: {},
  handler: async (ctx) =>
    (await ctx.db.query("admissionLetters").take(500))
      .filter((l) => !l.emailedAt)
      .map((l) => ({ id: l._id, name: l.fullName, kind: l.kind ?? "provisional" })),
});

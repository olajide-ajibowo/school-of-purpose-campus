import { ConvexError, v } from "convex/values";
import type { Id } from "../_generated/dataModel.d.ts";
import { mutation, type MutationCtx } from "../_generated/server";
import { requireViewer } from "../lib/auth.ts";

export const MAX_ATTACHMENTS = 3;
const MB = 1024 * 1024;
// Uploads must be claimed soon after they are made, so old files elsewhere in storage cannot be claimed.
const CLAIM_WINDOW_MS = 60 * 60 * 1000;

export type AttachmentKind = "image" | "file" | "audio";

// The AI gateway takes about 5 MB of raw file data per request, so images and documents stay under that.
const RULES: { kind: AttachmentKind; test: (type: string) => boolean; maxBytes: number; label: string }[] = [
  { kind: "image", test: (t) => /^image\/(png|jpe?g|webp|gif)$/.test(t), maxBytes: 4 * MB, label: "Images" },
  { kind: "file", test: (t) => t === "application/pdf" || t === "text/plain" || t === "text/markdown", maxBytes: 4 * MB, label: "Documents" },
  { kind: "audio", test: (t) => t.startsWith("audio/") || t === "video/webm", maxBytes: 20 * MB, label: "Voice notes" },
];

export const attachmentInput = v.object({ storageId: v.id("_storage"), name: v.string() });

export type StoredAttachment = {
  storageId: Id<"_storage">;
  kind: AttachmentKind;
  name: string;
  contentType: string;
  size: number;
};

const bad = (message: string) => new ConvexError({ code: "BAD_REQUEST", message });

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireViewer(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

// Records the uploader and checks the file straight away, so problems show before the message is sent.
export const claimUpload = mutation({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const meta = await ctx.db.system.get("_storage", args.storageId);
    if (!meta || Date.now() - meta._creationTime > CLAIM_WINDOW_MS) throw bad("That upload has expired. Please add the file again.");
    const owner = await ctx.db.query("bowoUploads").withIndex("by_storage", (q) => q.eq("storageId", args.storageId)).unique();
    if (owner && owner.userId !== me._id) throw new ConvexError({ code: "FORBIDDEN", message: "That file belongs to someone else" });
    const rule = ruleFor(meta.contentType);
    if (!rule || meta.size > rule.maxBytes) {
      await ctx.storage.delete(args.storageId);
      throw bad(rule ? `${rule.label} must be under ${rule.maxBytes / MB} MB.` : "BOWO AI can read images, PDFs, text files and voice notes.");
    }
    if (!owner) await ctx.db.insert("bowoUploads", { userId: me._id, storageId: args.storageId });
    return rule.kind;
  },
});

export function ruleFor(contentType: string | undefined) {
  const t = (contentType ?? "").split(";")[0]!.trim().toLowerCase();
  return RULES.find((r) => r.test(t)) ?? null;
}

// Type and size come from storage itself, never from the browser.
export async function checkAttachments(ctx: MutationCtx, userId: Id<"users">, input: { storageId: Id<"_storage">; name: string }[]): Promise<StoredAttachment[]> {
  if (input.length > MAX_ATTACHMENTS) throw bad(`You can share up to ${MAX_ATTACHMENTS} files with one message.`);
  const out: StoredAttachment[] = [];
  for (const a of input) {
    const owner = await ctx.db.query("bowoUploads").withIndex("by_storage", (q) => q.eq("storageId", a.storageId)).unique();
    const meta = await ctx.db.system.get("_storage", a.storageId);
    if (!owner || owner.userId !== userId || !meta) throw bad("One of your files did not finish uploading. Please add it again.");
    const rule = ruleFor(meta.contentType);
    if (!rule || meta.size > rule.maxBytes) throw bad("One of your files cannot be shared with BOWO AI.");
    out.push({ storageId: a.storageId, kind: rule.kind, name: a.name.trim().slice(0, 120) || "Attachment", contentType: (meta.contentType ?? "").split(";")[0]!.trim().toLowerCase(), size: meta.size });
  }
  return out;
}

export async function deleteAttachmentFiles(ctx: MutationCtx, attachments: { storageId: Id<"_storage"> }[] | undefined) {
  for (const a of attachments ?? []) {
    const row = await ctx.db.query("bowoUploads").withIndex("by_storage", (q) => q.eq("storageId", a.storageId)).unique();
    if (row) await ctx.db.delete("bowoUploads", row._id);
    await ctx.storage.delete(a.storageId);
  }
}

// A short title for a conversation that starts without words.
export function titleFor(text: string, attachments: StoredAttachment[]): string {
  if (text) return text.length > 60 ? `${text.slice(0, 57)}...` : text;
  const kind = attachments[0]?.kind;
  return kind === "audio" ? "Voice note" : kind === "image" ? "Shared an image" : "Shared a document";
}

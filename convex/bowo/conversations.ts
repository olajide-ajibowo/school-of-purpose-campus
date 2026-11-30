import { bowoReady } from "./availability.ts";
import { ConvexError, v } from "convex/values";
import { internalMutation, internalQuery, mutation, query } from "../_generated/server";
import type { MutationCtx } from "../_generated/server";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel.d.ts";
import { getViewer, requireViewer } from "../lib/auth.ts";
import { DAILY_MESSAGE_LIMIT, HISTORY_WINDOW, MAX_MESSAGES_PER_CONVERSATION, MAX_MESSAGE_LENGTH, STAGE_IDS } from "./prompt.ts";
import { attachmentInput, checkAttachments, deleteAttachmentFiles, titleFor, type StoredAttachment } from "./attachments.ts";
import { requireBowoConsent } from "./consent.ts";

// A message needs words, a file, or both.
async function readInput(ctx: MutationCtx, me: Doc<"users">, rawText: string, files: { storageId: Id<"_storage">; name: string }[] | undefined) {
  requireBowoConsent(me);
  const text = rawText.trim();
  if (text.length > MAX_MESSAGE_LENGTH) {
    throw new ConvexError({ code: "BAD_REQUEST", message: `Please keep your message under ${MAX_MESSAGE_LENGTH} characters.` });
  }
  const attachments = await checkAttachments(ctx, me._id, files ?? []);
  if (!text && attachments.length === 0) {
    throw new ConvexError({ code: "BAD_REQUEST", message: "Please write a message or add a file." });
  }
  return { text, attachments };
}

const withAttachments = (attachments: StoredAttachment[]) => (attachments.length ? { attachments } : {});

async function ownConversation(ctx: MutationCtx, conversationId: Id<"bowoConversations">, user: Doc<"users">) {
  const convo = await ctx.db.get("bowoConversations", conversationId);
  if (!convo || convo.userId !== user._id) {
    throw new ConvexError({ code: "NOT_FOUND", message: "Conversation not found" });
  }
  return convo;
}

// Counts one message against today's allowance. The cap keeps AI cost bounded.
async function spendAllowance(ctx: MutationCtx, userId: Id<"users">) {
  const day = new Date().toISOString().slice(0, 10);
  const row = await ctx.db.query("bowoUsage").withIndex("by_user_and_day", (q) => q.eq("userId", userId).eq("day", day)).unique();
  if (row && row.count >= DAILY_MESSAGE_LIMIT) {
    throw new ConvexError({ code: "BAD_REQUEST", message: "You have reached today's limit for BOWO AI. Please come back tomorrow." });
  }
  if (row) await ctx.db.patch("bowoUsage", row._id, { count: row.count + 1 });
  else await ctx.db.insert("bowoUsage", { userId, day, count: 1 });
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    const me = await getViewer(ctx);
    if (!me) return [];
    return await ctx.db
      .query("bowoConversations")
      .withIndex("by_user_and_updatedAt", (q) => q.eq("userId", me._id))
      .order("desc")
      .take(30);
  },
});

export const get = query({
  args: { conversationId: v.id("bowoConversations") },
  handler: async (ctx, args) => {
    const me = await getViewer(ctx);
    if (!me) return null;
    const convo = await ctx.db.get("bowoConversations", args.conversationId);
    if (!convo || convo.userId !== me._id) return null;
    const messages = await ctx.db
      .query("bowoMessages")
      .withIndex("by_conversation", (q) => q.eq("conversationId", convo._id))
      .take(MAX_MESSAGES_PER_CONVERSATION + 5);
    const withUrls = await Promise.all(
      messages.map(async (m) => ({
        ...m,
        attachments: m.attachments
          ? await Promise.all(m.attachments.map(async (a) => ({ ...a, url: await ctx.storage.getUrl(a.storageId) })))
          : undefined,
      })),
    );
    return { conversation: convo, messages: withUrls };
  },
});

// Starts a new conversation with the person's first words and asks the AI to reply.
export const start = mutation({
  args: { text: v.string(), attachments: v.optional(v.array(attachmentInput)) },
  handler: async (ctx, args): Promise<Id<"bowoConversations">> => {
    if (!bowoReady()) throw new ConvexError({ code: "UNAVAILABLE", message: "BOWO AI is coming soon." });
    const me = await requireViewer(ctx);
    const { text, attachments } = await readInput(ctx, me, args.text, args.attachments);
    await spendAllowance(ctx, me._id);
    const now = new Date().toISOString();
    const id = await ctx.db.insert("bowoConversations", {
      userId: me._id,
      title: titleFor(text, attachments),
      stage: "begin",
      pending: true,
      updatedAt: now,
    });
    await ctx.db.insert("bowoMessages", { conversationId: id, role: "user", content: text, ...withAttachments(attachments) });
    await ctx.scheduler.runAfter(0, internal.bowo.reply.run, { conversationId: id });
    return id;
  },
});

export const send = mutation({
  args: { conversationId: v.id("bowoConversations"), text: v.string(), attachments: v.optional(v.array(attachmentInput)) },
  handler: async (ctx, args) => {
    if (!bowoReady()) throw new ConvexError({ code: "UNAVAILABLE", message: "BOWO AI is coming soon." });
    const me = await requireViewer(ctx);
    const convo = await ownConversation(ctx, args.conversationId, me);
    const { text, attachments } = await readInput(ctx, me, args.text, args.attachments);
    if (convo.pending) {
      throw new ConvexError({ code: "CONFLICT", message: "BOWO AI is still replying. Please wait a moment." });
    }
    const existing = await ctx.db.query("bowoMessages").withIndex("by_conversation", (q) => q.eq("conversationId", convo._id)).take(MAX_MESSAGES_PER_CONVERSATION + 1);
    if (existing.length >= MAX_MESSAGES_PER_CONVERSATION) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "This conversation is full. Please start a new one." });
    }
    await spendAllowance(ctx, me._id);
    await ctx.db.insert("bowoMessages", { conversationId: convo._id, role: "user", content: text, ...withAttachments(attachments) });
    await ctx.db.patch("bowoConversations", convo._id, { pending: true, lastError: undefined, updatedAt: new Date().toISOString() });
    await ctx.scheduler.runAfter(0, internal.bowo.reply.run, { conversationId: convo._id });
    return null;
  },
});

// Lets the person try again after a failed reply, without adding a duplicate message.
export const retry = mutation({
  args: { conversationId: v.id("bowoConversations") },
  handler: async (ctx, args) => {
    if (!bowoReady()) throw new ConvexError({ code: "UNAVAILABLE", message: "BOWO AI is coming soon." });
    const me = await requireViewer(ctx);
    const convo = await ownConversation(ctx, args.conversationId, me);
    // A reply stuck for over two minutes (for example after a failed deploy) may be retried.
    const stuck = Date.now() - new Date(convo.updatedAt).getTime() > 120_000;
    if (convo.pending && !stuck) return null;
    await spendAllowance(ctx, me._id);
    await ctx.db.patch("bowoConversations", convo._id, { pending: true, lastError: undefined });
    await ctx.scheduler.runAfter(0, internal.bowo.reply.run, { conversationId: convo._id });
    return null;
  },
});

async function deleteMessages(ctx: MutationCtx, conversationId: Id<"bowoConversations">) {
  const rows = await ctx.db.query("bowoMessages").withIndex("by_conversation", (q) => q.eq("conversationId", conversationId)).take(200);
  for (const r of rows) {
    await deleteAttachmentFiles(ctx, r.attachments);
    await ctx.db.delete("bowoMessages", r._id);
  }
}

export const remove = mutation({
  args: { conversationId: v.id("bowoConversations") },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const convo = await ownConversation(ctx, args.conversationId, me);
    await deleteMessages(ctx, convo._id);
    await ctx.db.delete("bowoConversations", convo._id);
    return null;
  },
});

export const removeAll = mutation({
  args: {},
  handler: async (ctx) => {
    const me = await requireViewer(ctx);
    const convos = await ctx.db.query("bowoConversations").withIndex("by_user_and_updatedAt", (q) => q.eq("userId", me._id)).take(30);
    for (const c of convos) {
      await deleteMessages(ctx, c._id);
      await ctx.db.delete("bowoConversations", c._id);
    }
    return null;
  },
});

// ---- Used only by the reply action ----

export const forReply = internalQuery({
  args: { conversationId: v.id("bowoConversations") },
  handler: async (ctx, args) => {
    const convo = await ctx.db.get("bowoConversations", args.conversationId);
    if (!convo) return null;
    const rows = await ctx.db.query("bowoMessages").withIndex("by_conversation", (q) => q.eq("conversationId", convo._id)).order("desc").take(HISTORY_WINDOW);
    return rows.reverse().map((m) => ({
      messageId: m._id,
      role: m.role,
      content: m.content,
      attachments: (m.attachments ?? []).map((a) => ({ storageId: a.storageId, kind: a.kind, name: a.name, contentType: a.contentType, size: a.size, transcript: a.transcript ?? null })),
    }));
  },
});

// Keeps what was said in a voice note so it is only transcribed once.
export const saveTranscript = internalMutation({
  args: { messageId: v.id("bowoMessages"), storageId: v.id("_storage"), transcript: v.string() },
  handler: async (ctx, args) => {
    const m = await ctx.db.get("bowoMessages", args.messageId);
    if (!m?.attachments) return null;
    await ctx.db.patch("bowoMessages", m._id, {
      attachments: m.attachments.map((a) => (a.storageId === args.storageId ? { ...a, transcript: args.transcript.slice(0, 6000) } : a)),
    });
    return null;
  },
});

export const saveReply = internalMutation({
  args: {
    conversationId: v.id("bowoConversations"),
    content: v.string(),
    stage: v.string(),
    sources: v.array(v.object({ title: v.string(), section: v.string() })),
    next: v.optional(v.union(v.literal("lecturer"), v.literal("blueprint"), v.literal("both"))),
  },
  handler: async (ctx, args) => {
    const convo = await ctx.db.get("bowoConversations", args.conversationId);
    if (!convo) return null;
    const stage = (STAGE_IDS as readonly string[]).includes(args.stage) ? args.stage : convo.stage;
    if (stage !== "begin") {
      const j = await ctx.db.query("bowoJourney").withIndex("by_user", (q) => q.eq("userId", convo.userId)).unique();
      if (!j) await ctx.db.insert("bowoJourney", { userId: convo.userId, stages: [stage] });
      else if (!j.stages.includes(stage)) await ctx.db.patch("bowoJourney", j._id, { stages: [...j.stages, stage] });
    }
    await ctx.db.insert("bowoMessages", { conversationId: convo._id, role: "assistant", content: args.content, sources: args.sources.length ? args.sources : undefined, next: args.next });
    await ctx.db.patch("bowoConversations", convo._id, { pending: false, stage, lastError: undefined, updatedAt: new Date().toISOString() });
    return null;
  },
});

export const failReply = internalMutation({
  args: { conversationId: v.id("bowoConversations"), message: v.string() },
  handler: async (ctx, args) => {
    const convo = await ctx.db.get("bowoConversations", args.conversationId);
    if (!convo) return null;
    await ctx.db.patch("bowoConversations", convo._id, { pending: false, lastError: args.message });
    return null;
  },
});

import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { isAdminRole, isStaffRole, requireViewer } from "../lib/auth.ts";
import { notify } from "../lib/notify.ts";

const preview = (t: string): string => (t.length > 80 ? `${t.slice(0, 80)}...` : t);

// Students see their own threads. Lecturers see unassigned threads and their own. Admins see all.
async function canAccess(user: Doc<"users">, c: Doc<"conversations">): Promise<boolean> {
  if (c.studentId === user._id) return true;
  if (isAdminRole(user.role)) return true;
  return user.role === "lecturer" && (!c.assignedTo || c.assignedTo === user._id);
}

async function load(ctx: QueryCtx | MutationCtx, id: Id<"conversations">, user: Doc<"users">): Promise<Doc<"conversations">> {
  const c = await ctx.db.get("conversations", id);
  if (!c || !(await canAccess(user, c))) throw new ConvexError({ code: "NOT_FOUND", message: "Conversation not found" });
  return c;
}

// Whether any lecturer exists to answer; the UI shows an alternative contact if not.
export const availability = query({
  args: {},
  handler: async (ctx) => {
    await requireViewer(ctx);
    const lecturers = await ctx.db.query("users").take(300);
    return { hasLecturer: lecturers.some((u) => u.role === "lecturer") };
  },
});

export const myThreads = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireViewer(ctx);
    return await ctx.db
      .query("conversations")
      .withIndex("by_student_and_last", (q) => q.eq("studentId", user._id))
      .order("desc")
      .take(50);
  },
});

export const staffThreads = query({
  args: { status: v.union(v.literal("open"), v.literal("resolved"), v.literal("escalated")), search: v.string() },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    if (!isStaffRole(user.role)) throw new ConvexError({ code: "FORBIDDEN", message: "Staff only" });
    const rows = await ctx.db
      .query("conversations")
      .withIndex("by_status_and_last", (q) => q.eq("status", args.status))
      .order("desc")
      .take(100);
    const term = args.search.trim().toLowerCase();
    const visible = rows.filter((c) => isAdminRole(user.role) || !c.assignedTo || c.assignedTo === user._id);
    const withNames = await Promise.all(
      visible.map(async (c) => ({ ...c, studentName: (await ctx.db.get("users", c.studentId))?.name ?? "Student" })),
    );
    return term
      ? withNames.filter((c) => `${c.subject} ${c.studentName} ${c.lastPreview}`.toLowerCase().includes(term))
      : withNames;
  },
});

export const unreadCount = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireViewer(ctx);
    const mine = await ctx.db.query("conversations").withIndex("by_student_and_last", (q) => q.eq("studentId", user._id)).take(50);
    return mine.reduce((n, c) => n + c.studentUnread, 0);
  },
});

export const thread = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    const c = await load(ctx, args.conversationId, user);
    const messages = await ctx.db
      .query("chatMessages")
      .withIndex("by_conversation", (q) => q.eq("conversationId", c._id))
      .order("asc")
      .take(500);
    const student = await ctx.db.get("users", c.studentId);
    const assignee = c.assignedTo ? await ctx.db.get("users", c.assignedTo) : null;
    return {
      conversation: c,
      messages,
      studentName: student?.name ?? "Student",
      assigneeName: assignee?.name ?? null,
      viewerIsStudent: c.studentId === user._id,
    };
  },
});

export const start = mutation({
  args: { subject: v.string(), body: v.string(), programmeId: v.optional(v.id("programmes")) },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    const subject = args.subject.trim().slice(0, 120);
    const body = args.body.trim().slice(0, 4000);
    if (!subject || !body) throw new ConvexError({ code: "BAD_REQUEST", message: "Add a subject and a message" });
    const now = new Date().toISOString();
    const id = await ctx.db.insert("conversations", {
      studentId: user._id,
      subject,
      programmeId: args.programmeId,
      status: "open",
      lastMessageAt: now,
      lastPreview: preview(body),
      studentUnread: 0,
      staffUnread: 1,
    });
    await ctx.db.insert("chatMessages", { conversationId: id, senderId: user._id, fromStaff: false, body, sentAt: now });
    const staff = await ctx.db.query("users").take(300);
    for (const s of staff.filter((u) => u.role === "lecturer" || isAdminRole(u.role))) {
      await notify(ctx, s._id, "messages", "New student message", subject, "/messages?c=" + id, user.displayName ?? user.name ?? "a student");
    }
    return id;
  },
});

export const send = mutation({
  args: { conversationId: v.id("conversations"), body: v.string() },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    const c = await load(ctx, args.conversationId, user);
    const body = args.body.trim().slice(0, 4000);
    if (!body) throw new ConvexError({ code: "BAD_REQUEST", message: "Write a message first" });
    const fromStaff = c.studentId !== user._id;
    if (fromStaff && !isStaffRole(user.role)) throw new ConvexError({ code: "FORBIDDEN", message: "Not allowed" });
    const now = new Date().toISOString();
    await ctx.db.insert("chatMessages", { conversationId: c._id, senderId: user._id, fromStaff, body, sentAt: now });
    await ctx.db.patch("conversations", c._id, {
      lastMessageAt: now,
      lastPreview: preview(body),
      // A reply to a resolved thread reopens it.
      status: c.status === "resolved" ? "open" : c.status,
      studentUnread: fromStaff ? c.studentUnread + 1 : c.studentUnread,
      staffUnread: fromStaff ? 0 : c.staffUnread + 1,
      assignedTo: fromStaff && !c.assignedTo && user.role === "lecturer" ? user._id : c.assignedTo,
      staffLastReadAt: fromStaff ? now : c.staffLastReadAt,
    });
    if (fromStaff) await notify(ctx, c.studentId, "messages", "Reply from your lecturer", preview(body), "/messages?c=" + c._id, user.displayName ?? user.name ?? "your lecturer");
    else if (c.assignedTo) await notify(ctx, c.assignedTo, "messages", "New student message", preview(body), "/messages?c=" + c._id, user.displayName ?? user.name ?? "a student");
    return null;
  },
});

export const markRead = mutation({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    const c = await load(ctx, args.conversationId, user);
    if (c.studentId === user._id) {
      if (c.studentUnread) await ctx.db.patch("conversations", c._id, { studentUnread: 0 });
    } else if (c.staffUnread || !c.staffLastReadAt) {
      await ctx.db.patch("conversations", c._id, { staffUnread: 0, staffLastReadAt: new Date().toISOString() });
    }
    return null;
  },
});

export const setStatus = mutation({
  args: { conversationId: v.id("conversations"), status: v.union(v.literal("open"), v.literal("resolved"), v.literal("escalated")) },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    if (!isStaffRole(user.role)) throw new ConvexError({ code: "FORBIDDEN", message: "Staff only" });
    const c = await load(ctx, args.conversationId, user);
    await ctx.db.patch("conversations", c._id, { status: args.status });
    if (args.status === "escalated") {
      const people = await ctx.db.query("users").take(300);
      for (const a of people.filter((u) => isAdminRole(u.role))) {
        await notify(ctx, a._id, "messages", "Conversation escalated", c.subject, "/messages");
      }
    }
    return null;
  },
});

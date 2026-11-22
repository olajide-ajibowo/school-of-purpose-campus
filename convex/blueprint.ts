import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { notify } from "./lib/notify.ts";
import { getViewer, isAdminRole, requireStaff, requireViewer } from "./lib/auth.ts";

type Status = NonNullable<Doc<"blueprints">["status"]>;

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function makeCode(): string {
  let out = "BP-";
  for (let i = 0; i < 10; i++) {
    out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return out;
}

function statusOf(b: Doc<"blueprints">): Status {
  return b.status ?? "draft";
}

async function mineOrNull(ctx: QueryCtx | MutationCtx, userId: Doc<"users">["_id"]) {
  return await ctx.db
    .query("blueprints")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .unique();
}

// Blueprints are private: only the owner (and reviewing staff) can read them.
export const getMine = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return null;
    const b = await mineOrNull(ctx, user._id);
    if (!b) return null;
    return { ...b, status: statusOf(b), version: b.version ?? 0 };
  },
});

export const save = mutation({
  args: { items: v.record(v.string(), v.string()) },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    const existing = await mineOrNull(ctx, user._id);
    const updatedAt = new Date().toISOString();
    if (!existing) {
      await ctx.db.insert("blueprints", {
        userId: user._id,
        items: args.items,
        updatedAt,
        status: "draft",
        version: 0,
      });
      return null;
    }
    const status = statusOf(existing);
    if (status === "submitted" || status === "under_review") {
      throw new ConvexError({
        code: "FORBIDDEN",
        message: "Your Blueprint is with a lecturer. You can edit it once it is returned.",
      });
    }
    // Editing an approved Blueprint drops it back to draft so it must be reviewed again.
    await ctx.db.patch("blueprints", existing._id, {
      items: args.items,
      updatedAt,
      status: status === "approved" ? "draft" : status,
    });
    return null;
  },
});

export const submit = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await requireViewer(ctx);
    const b = await mineOrNull(ctx, user._id);
    if (!b) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Start your Blueprint first" });
    }
    const status = statusOf(b);
    if (status === "submitted" || status === "under_review" || status === "approved") {
      throw new ConvexError({ code: "CONFLICT", message: "Nothing new to submit" });
    }
    const filled = Object.values(b.items).filter((t) => t.trim()).length;
    if (filled === 0) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Fill in at least one item before submitting" });
    }
    const version = (b.version ?? 0) + 1;
    const now = new Date().toISOString();
    await ctx.db.insert("blueprintVersions", {
      blueprintId: b._id,
      version,
      items: b.items,
      submittedAt: now,
      outcome: "pending",
    });
    await ctx.db.patch("blueprints", b._id, {
      status: "submitted",
      version,
      feedback: undefined,
      updatedAt: now,
    });
    return null;
  },
});

export const myVersions = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return [];
    const b = await mineOrNull(ctx, user._id);
    if (!b) return [];
    const rows = await ctx.db
      .query("blueprintVersions")
      .withIndex("by_blueprint", (q) => q.eq("blueprintId", b._id))
      .order("desc")
      .take(50);
    return rows.map(({ _id, version, submittedAt, outcome, feedback, reviewerName, reviewedAt }) => ({
      _id, version, submittedAt, outcome, feedback, reviewerName, reviewedAt,
    }));
  },
});

// ---- Lecturer review ----

export const queue = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const waiting = await ctx.db.query("blueprints").withIndex("by_status", (q) => q.eq("status", "submitted")).take(50);
    const reviewing = await ctx.db.query("blueprints").withIndex("by_status", (q) => q.eq("status", "under_review")).take(50);
    return await Promise.all(
      [...waiting, ...reviewing].map(async (b) => {
        const student = await ctx.db.get("users", b.userId);
        return { blueprint: b, studentName: student?.name ?? student?.email ?? "Student" };
      }),
    );
  },
});

export const startReview = mutation({
  args: { blueprintId: v.id("blueprints") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const b = await ctx.db.get("blueprints", args.blueprintId);
    if (b && statusOf(b) === "submitted") {
      await ctx.db.patch("blueprints", b._id, { status: "under_review" });
    }
    return null;
  },
});

export const review = mutation({
  args: {
    blueprintId: v.id("blueprints"),
    decision: v.union(v.literal("approved"), v.literal("changes_requested"), v.literal("rejected")),
    feedback: v.string(),
  },
  handler: async (ctx, args) => {
    const reviewer = await requireStaff(ctx);
    const b = await ctx.db.get("blueprints", args.blueprintId);
    if (!b) throw new ConvexError({ code: "NOT_FOUND", message: "Blueprint not found" });
    const status = statusOf(b);
    if (status !== "submitted" && status !== "under_review") {
      throw new ConvexError({ code: "CONFLICT", message: "This Blueprint is not awaiting review" });
    }
    if (b.userId === reviewer._id) {
      throw new ConvexError({ code: "FORBIDDEN", message: "You cannot review your own Blueprint" });
    }
    if (args.decision !== "approved" && !args.feedback.trim()) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Please explain what must change" });
    }
    const version = await ctx.db
      .query("blueprintVersions")
      .withIndex("by_blueprint", (q) => q.eq("blueprintId", b._id))
      .order("desc")
      .first();
    if (!version) throw new ConvexError({ code: "NOT_FOUND", message: "Version not found" });
    const now = new Date().toISOString();
    const reviewerName = reviewer.name ?? reviewer.email ?? "Lecturer";
    await ctx.db.patch("blueprintVersions", version._id, {
      outcome: args.decision,
      feedback: args.feedback.trim() || undefined,
      reviewerName,
      reviewedAt: now,
    });
    await ctx.db.patch("blueprints", b._id, {
      status: args.decision,
      feedback: args.feedback.trim() || undefined,
      reviewerName,
    });
    const label = args.decision === "approved" ? "approved" : args.decision === "rejected" ? "rejected" : "returned with feedback";
    await notify(ctx, b.userId, "reviews", "Blueprint " + label, args.feedback.trim() || "Open your Blueprint to see the result.", "/blueprint");
    if (args.decision === "approved") {
      await recordApproval(ctx, b, version, reviewer, reviewerName, now);
    }
    return null;
  },
});

async function recordApproval(
  ctx: MutationCtx,
  b: Doc<"blueprints">,
  version: Doc<"blueprintVersions">,
  reviewer: Doc<"users">,
  lecturerName: string,
  approvedAt: string,
) {
  const student = await ctx.db.get("users", b.userId);
  // The signature is the approving lecturer's own, and is only attached now, at approval.
  const signature = await ctx.db
    .query("staffAssets")
    .withIndex("by_kind_and_user", (q) => q.eq("kind", "signature").eq("userId", reviewer._id))
    .first();
  const stamp = await ctx.db.query("staffAssets").order("desc").take(20);
  const officialStamp = stamp.find((a) => a.kind === "stamp");
  await ctx.db.insert("blueprintApprovals", {
    blueprintId: b._id,
    versionId: version._id,
    code: makeCode(),
    studentName: student?.name ?? student?.email ?? "Student",
    lecturerName,
    approvedAt,
    version: version.version,
    signatureId: signature?.storageId,
    stampId: officialStamp?.storageId,
  });
}

// Owner (or staff) can read the approved document data for the PDF.
export const approvedDocument = query({
  args: { blueprintId: v.optional(v.id("blueprints")) },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const b = args.blueprintId
      ? await ctx.db.get("blueprints", args.blueprintId)
      : await mineOrNull(ctx, viewer._id);
    if (!b || statusOf(b) !== "approved") return null;
    const isStaff = viewer.role === "lecturer" || isAdminRole(viewer.role);
    if (b.userId !== viewer._id && !isStaff) return null;
    const versions = await ctx.db
      .query("blueprintVersions")
      .withIndex("by_blueprint", (q) => q.eq("blueprintId", b._id))
      .order("desc")
      .take(50);
    const approved = versions.find((x) => x.outcome === "approved");
    if (!approved) return null;
    const approval = await ctx.db
      .query("blueprintApprovals")
      .withIndex("by_version", (q) => q.eq("versionId", approved._id))
      .unique();
    if (!approval) return null;
    return {
      items: approved.items,
      approval,
      // Only expose the approval marks while the current text is still the approved text.
      signatureUrl: approval.signatureId ? await ctx.storage.getUrl(approval.signatureId) : null,
      stampUrl: approval.stampId ? await ctx.storage.getUrl(approval.stampId) : null,
    };
  },
});

// Public: confirms a document reference without exposing Blueprint content.
export const verify = query({
  args: { code: v.string() },
  handler: async (ctx, args) => {
    const a = await ctx.db
      .query("blueprintApprovals")
      .withIndex("by_code", (q) => q.eq("code", args.code.trim().toUpperCase()))
      .unique();
    if (!a) return null;
    return {
      studentName: a.studentName,
      lecturerName: a.lecturerName,
      approvedAt: a.approvedAt,
      version: a.version,
      code: a.code,
    };
  },
});

// ---- Signature and stamp assets ----

export const generateAssetUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

export const saveAsset = mutation({
  args: { kind: v.union(v.literal("signature"), v.literal("stamp")), storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    const user = await requireStaff(ctx);
    if (args.kind === "stamp" && !isAdminRole(user.role)) {
      throw new ConvexError({ code: "FORBIDDEN", message: "Only administrators can set the school stamp" });
    }
    const existing = await ctx.db
      .query("staffAssets")
      .withIndex("by_kind_and_user", (q) => q.eq("kind", args.kind).eq("userId", user._id))
      .first();
    if (existing) {
      await ctx.storage.delete(existing.storageId);
      await ctx.db.delete("staffAssets", existing._id);
    }
    await ctx.db.insert("staffAssets", { kind: args.kind, userId: user._id, storageId: args.storageId });
    return null;
  },
});

export const myAssets = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user || !(user.role === "lecturer" || isAdminRole(user.role))) return null;
    const rows = await ctx.db.query("staffAssets").order("desc").take(50);
    const sig = rows.find((r) => r.kind === "signature" && r.userId === user._id);
    const stamp = rows.find((r) => r.kind === "stamp");
    return {
      signatureUrl: sig ? await ctx.storage.getUrl(sig.storageId) : null,
      stampUrl: stamp ? await ctx.storage.getUrl(stamp.storageId) : null,
      canSetStamp: isAdminRole(user.role),
    };
  },
});

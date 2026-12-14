import { ConvexError, v } from "convex/values";
import { internalMutation, internalQuery, mutation, query } from "../_generated/server";
import type { MutationCtx } from "../_generated/server";
import type { Id } from "../_generated/dataModel.d.ts";
import { requireAdmin, requireStaff } from "../lib/auth.ts";

const MAX_CHUNK = 1800;
const CHUNKS_PER_BATCH = 40;
const MAX_TEXT = 400_000;

// Splits pasted text into excerpts. Lines that look like headings ("Chapter 3", "CHAPTER ONE", "Lesson 2")
// become the section label, so citations only ever use headings that really exist in the text.
export function splitIntoChunks(text: string): { section: string; text: string }[] {
  const headingRe = /^\s*(chapter|lesson|part|section|module|week|unit)\s+[\w.:-]+.*$/i;
  const out: { section: string; text: string }[] = [];
  let section = "Opening section";
  let buf = "";
  const flush = () => {
    const t = buf.trim();
    if (t) out.push({ section, text: t });
    buf = "";
  };
  for (const para of text.replace(/\r/g, "").split(/\n{2,}/)) {
    const first = para.trim().split("\n")[0] ?? "";
    if (headingRe.test(first) && first.length <= 90) {
      flush();
      section = first.trim();
    }
    if (buf.length + para.length > MAX_CHUNK && buf) flush();
    if (para.length > MAX_CHUNK) {
      for (let i = 0; i < para.length; i += MAX_CHUNK) {
        buf = para.slice(i, i + MAX_CHUNK);
        flush();
      }
    } else {
      buf += (buf ? "\n\n" : "") + para;
    }
  }
  flush();
  return out;
}

async function deleteChunkBatch(ctx: MutationCtx, sourceId: Id<"knowledgeSources">) {
  const rows = await ctx.db.query("knowledgeChunks").withIndex("by_source", (q) => q.eq("sourceId", sourceId)).take(CHUNKS_PER_BATCH);
  for (const r of rows) await ctx.db.delete("knowledgeChunks", r._id);
  return rows.length;
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    return await ctx.db.query("knowledgeSources").order("desc").take(100);
  },
});

const kindV = v.union(v.literal("book"), v.literal("lecture"), v.literal("bible"), v.literal("other"));

// Creates an empty source. Text is then added in batches so no single save is too large.
export const createSource = mutation({
  args: { title: v.string(), author: v.optional(v.string()), kind: kindV },
  handler: async (ctx, args): Promise<Id<"knowledgeSources">> => {
    await requireAdmin(ctx);
    const title = args.title.trim();
    if (!title) throw new ConvexError({ code: "BAD_REQUEST", message: "Please give the material a title." });
    return await ctx.db.insert("knowledgeSources", {
      title: title.slice(0, 150),
      author: args.author?.trim() || undefined,
      kind: args.kind,
      status: "indexing",
      chunkCount: 0,
      updatedAt: new Date().toISOString(),
    });
  },
});

export const addText = mutation({
  args: { sourceId: v.id("knowledgeSources"), text: v.string(), order: v.number() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const source = await ctx.db.get("knowledgeSources", args.sourceId);
    if (!source) throw new ConvexError({ code: "NOT_FOUND", message: "Material not found" });
    if (args.text.length > MAX_TEXT) throw new ConvexError({ code: "BAD_REQUEST", message: "That piece is too large. Add it in smaller parts." });
    const chunks = splitIntoChunks(args.text);
    if (chunks.length > CHUNKS_PER_BATCH * 12) throw new ConvexError({ code: "BAD_REQUEST", message: "That piece is too large. Add it in smaller parts." });
    let n = args.order;
    for (const c of chunks) {
      await ctx.db.insert("knowledgeChunks", { sourceId: source._id, sourceTitle: source.title, section: c.section, order: n++, text: c.text });
    }
    await ctx.db.patch("knowledgeSources", source._id, { chunkCount: source.chunkCount + chunks.length, updatedAt: new Date().toISOString() });
    return chunks.length;
  },
});

export const finish = mutation({
  args: { sourceId: v.id("knowledgeSources") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const source = await ctx.db.get("knowledgeSources", args.sourceId);
    if (!source) return null;
    if (source.chunkCount === 0) throw new ConvexError({ code: "BAD_REQUEST", message: "No text was added." });
    await ctx.db.patch("knowledgeSources", source._id, { status: "indexed", updatedAt: new Date().toISOString() });
    return null;
  },
});

// Removes up to one batch of excerpts. The page calls this until it reports done, then the source goes.
export const removeBatch = mutation({
  args: { sourceId: v.id("knowledgeSources") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const source = await ctx.db.get("knowledgeSources", args.sourceId);
    if (!source) return true;
    // Take it offline first so the AI stops using a half-deleted source.
    if (source.status !== "indexing") await ctx.db.patch("knowledgeSources", source._id, { status: "indexing" });
    const n = await deleteChunkBatch(ctx, source._id);
    if (n < CHUNKS_PER_BATCH) {
      await ctx.db.delete("knowledgeSources", source._id);
      return true;
    }
    return false;
  },
});

export const preview = query({
  args: { sourceId: v.id("knowledgeSources") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    return await ctx.db.query("knowledgeChunks").withIndex("by_source", (q) => q.eq("sourceId", args.sourceId)).take(5);
  },
});

// Excerpts for one reply. Only chunks from fully indexed sources are returned.
export const retrieve = internalQuery({
  args: { query: v.string() },
  handler: async (ctx, args) => {
    const sources = await ctx.db.query("knowledgeSources").withIndex("by_status", (q) => q.eq("status", "indexed")).take(50);
    if (sources.length === 0) return { titles: [] as string[], excerpts: [] as { title: string; section: string; text: string }[] };
    const live = new Set<string>(sources.map((s) => s._id));
    const hits = await ctx.db.query("knowledgeChunks").withSearchIndex("search_text", (q) => q.search("text", args.query)).take(12);
    const excerpts = hits
      .filter((h) => live.has(h.sourceId))
      .slice(0, 4)
      .map((h) => ({ title: h.sourceTitle, section: h.section, text: h.text }));
    return { titles: sources.map((s) => s.title), excerpts };
  },
});

// Replaces (by title) a whole text source in one go, for material loaded by staff jobs.
export const replaceSourceInternal = internalMutation({
  args: { title: v.string(), author: v.optional(v.string()), kind: kindV, text: v.string() },
  handler: async (ctx, args): Promise<string> => {
    const old = (await ctx.db.query("knowledgeSources").take(200)).find((s) => s.title === args.title);
    if (old) {
      while ((await deleteChunkBatch(ctx, old._id)) > 0) { /* clear */ }
      await ctx.db.delete("knowledgeSources", old._id);
    }
    const chunks = splitIntoChunks(args.text);
    const id = await ctx.db.insert("knowledgeSources", { title: args.title, author: args.author, kind: args.kind, status: "indexed", chunkCount: chunks.length, updatedAt: new Date().toISOString() });
    let n = 0;
    for (const c of chunks) await ctx.db.insert("knowledgeChunks", { sourceId: id, sourceTitle: args.title, section: c.section, order: n++, text: c.text });
    return `${args.title}: ${chunks.length} excerpts`;
  },
});

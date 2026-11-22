import { v } from "convex/values";
import { internalAction, internalMutation, internalQuery } from "../_generated/server";
import { internal } from "../_generated/api";
import { citesSource } from "../lib/examKinds.ts";
import { aiJsonHeaders, aiModels, chatCompletionsUrl } from "../lib/ai.ts";

// One-off cleanup: older questions cite books and chapters, which the school asked us to remove.
// Only the wording changes. Answer keys stay exactly as they were.

const BATCH = 25;

export const flagged = internalQuery({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("questionBank").take(2000);
    return rows
      .filter((r) => citesSource(r.prompt) || r.options.some(citesSource))
      .slice(0, BATCH)
      .map((r) => ({ id: r._id, type: r.type, prompt: r.prompt, options: r.options }));
  },
});

export const applyRewrite = internalMutation({
  args: { id: v.id("questionBank"), prompt: v.string(), options: v.array(v.string()) },
  handler: async (ctx, args): Promise<boolean> => {
    const q = await ctx.db.get("questionBank", args.id);
    if (!q) return false;
    const prompt = args.prompt.trim();
    // Keep option count identical so stored correct-answer indexes stay valid.
    const options = q.options.length === args.options.length ? args.options.map((o) => o.trim()) : q.options;
    if (!prompt || citesSource(prompt) || options.some(citesSource) || options.some((o) => !o)) return false;
    await ctx.db.patch("questionBank", q._id, { prompt, options: q.type === "truefalse" ? q.options : options });
    return true;
  },
});

const SYSTEM = `You rewrite exam questions for a Christian purpose-discovery school so they are asked directly.
Remove every mention of a book title, author, chapter, lesson number, page, "according to", "the book says", or "in the ... chapter".
Keep the exact meaning, so the same answer is still correct. Keep option order and option count exactly the same. Rewrite options only if they cite a source.
For true/false statements, keep the statement's truth value unchanged.
Reply with JSON only: {"items":[{"id":"...","prompt":"...","options":["..."]}]}`;

type Reply = { items?: { id?: unknown; prompt?: unknown; options?: unknown }[] };
type GatewayResponse = { choices?: { message?: { content?: string | null } }[] };

export const rewriteCitations = internalAction({
  args: { round: v.optional(v.number()) },
  handler: async (ctx, args): Promise<{ fixed: number; remaining: number }> => {
    const round = args.round ?? 0;
    const rows = await ctx.runQuery(internal.exams.cleanup.flagged, {});
    if (rows.length === 0) return { fixed: 0, remaining: 0 };
    const res = await fetch(chatCompletionsUrl(), {
      method: "POST",
      headers: aiJsonHeaders(),
      body: JSON.stringify({
        model: aiModels.chat(),
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: JSON.stringify({ items: rows }) },
        ],
      }),
    });
    if (!res.ok) throw new Error(`Gateway error ${res.status}`);
    const data = (await res.json()) as GatewayResponse;
    let parsed: Reply;
    try {
      parsed = JSON.parse(data.choices?.[0]?.message?.content ?? "{}") as Reply;
    } catch {
      parsed = {};
    }
    const known = new Map(rows.map((r) => [String(r.id), r.id]));
    let fixed = 0;
    for (const item of parsed.items ?? []) {
      const id = known.get(String(item.id));
      if (!id || typeof item.prompt !== "string") continue;
      const options = Array.isArray(item.options) ? item.options.map(String) : [];
      if (await ctx.runMutation(internal.exams.cleanup.applyRewrite, { id, prompt: item.prompt, options })) fixed++;
    }
    // Continue with the next batch; stop after a fixed number of rounds so this can never loop forever.
    if (fixed > 0 && round < 10) await ctx.scheduler.runAfter(0, internal.exams.cleanup.rewriteCitations, { round: round + 1 });
    return { fixed, remaining: rows.length - fixed };
  },
});

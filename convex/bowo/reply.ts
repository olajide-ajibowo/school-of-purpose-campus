import { v } from "convex/values";
import { internalAction } from "../_generated/server";
import { internal } from "../_generated/api";
import { buildSystemPrompt } from "./prompt.ts";
import { buildMessages, ensureTranscripts, searchableWords } from "./media.ts";
import { aiJsonHeaders, aiModels, chatCompletionsUrl } from "../lib/ai.ts";

type GatewayResponse = { choices?: { message?: { content?: string | null } }[] };

const STAGE_TAG = /\[\[STAGE:\s*([a-z]+)\s*\]\]/i;
const NEXT_TAG = /\[\[NEXT:\s*(lecturer|blueprint|both)\s*\]\]/i;
const ANY_TAG = /\[\[(?:STAGE|NEXT):[^\]]*\]\]/gi;

// Writes the AI reply on the server, so the key never reaches the browser.
export const run = internalAction({
  args: { conversationId: v.id("bowoConversations") },
  handler: async (ctx, args): Promise<null> => {
    const fail = async (message: string) => {
      await ctx.runMutation(internal.bowo.conversations.failReply, { conversationId: args.conversationId, message });
      return null;
    };
    const history = await ctx.runQuery(internal.bowo.conversations.forReply, { conversationId: args.conversationId });
    if (!history) return null;
    try {
      try {
        await ensureTranscripts(ctx, history);
      } catch {
        return await fail("BOWO AI could not listen to your voice note. Please try again, or type your message.");
      }
      // Look up approved material that matches the person's latest words (plus the one before it for context).
      const recent = history.filter((m) => m.role === "user").slice(-2).map(searchableWords).join(" ");
      const found = await ctx.runQuery(internal.bowo.knowledge.retrieve, { query: recent.slice(0, 500) });
      const messages = await buildMessages(ctx, history);
      const res = await fetch(chatCompletionsUrl(), {
        method: "POST",
        headers: aiJsonHeaders(),
        body: JSON.stringify({
          model: aiModels.chat(),
          reasoning_effort: "none",
          messages: [{ role: "system", content: buildSystemPrompt(found.titles, found.excerpts) }, ...messages],
        }),
      });
      if (!res.ok) return await fail("BOWO AI is unavailable right now. Please try again in a moment.");
      const data = (await res.json()) as GatewayResponse;
      const raw = data.choices?.[0]?.message?.content?.trim();
      if (!raw) return await fail("BOWO AI did not return a reply. Please try again.");
      const tag = STAGE_TAG.exec(raw);
      const next = NEXT_TAG.exec(raw)?.[1]?.toLowerCase();
      const content = raw.replace(ANY_TAG, "").trim();
      await ctx.runMutation(internal.bowo.conversations.saveReply, {
        conversationId: args.conversationId,
        content: content || raw,
        stage: tag?.[1]?.toLowerCase() ?? "",
        next: next === "lecturer" || next === "blueprint" || next === "both" ? next : undefined,
        sources: found.excerpts.map((e) => ({ title: e.title, section: e.section })),
      });
      return null;
    } catch {
      return await fail("BOWO AI could not be reached. Please check your connection and try again.");
    }
  },
});

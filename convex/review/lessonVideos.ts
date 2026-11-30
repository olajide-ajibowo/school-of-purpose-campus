// Making missing lesson videos (Nov 2026): narration audio, upload and attaching to the lesson.
import { v } from "convex/values";
import { internalAction, internalMutation } from "../_generated/server.js";
import { aiAuthHeader, aiBaseUrl } from "../lib/ai.ts";

// Speaks one passage with the school's AI key and returns a download link.
export const speak = internalAction({
  args: { text: v.string(), voice: v.optional(v.string()) },
  handler: async (ctx, args): Promise<string> => {
    const res = await fetch(`${aiBaseUrl()}/audio/speech`, {
      method: "POST",
      headers: { ...aiAuthHeader(), "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.AI_TTS_MODEL ?? "gpt-4o-mini-tts",
        voice: args.voice ?? process.env.AI_TTS_VOICE ?? "coral",
        input: args.text,
        instructions: "A warm, clear and encouraging Christian teacher speaking to students. Unhurried, natural pace, with gentle emphasis on key phrases.",
        response_format: "mp3",
      }),
    });
    if (!res.ok) throw new Error(`Speech failed: ${res.status} ${(await res.text()).slice(0, 200)}`);
    const id = await ctx.storage.store(await res.blob());
    return (await ctx.storage.getUrl(id))!;
  },
});

export const uploadUrl = internalMutation({ args: {}, handler: async (ctx) => await ctx.storage.generateUploadUrl() });

// Puts the video on the lesson's video item and marks the lesson as having a video.
export const attach = internalMutation({
  args: { code: v.string(), storageId: v.id("_storage") },
  handler: async (ctx, args): Promise<string> => {
    const unit = (await ctx.db.query("units").take(2000)).find((u) => u.code === args.code);
    if (!unit) throw new Error(`No lesson ${args.code}`);
    const items = await ctx.db.query("lessons").withIndex("by_course", (q) => q.eq("courseId", unit.courseId)).take(200);
    const video = items.find((l) => l.unitId === unit._id && l.kind === "video");
    if (!video) throw new Error(`No video item for ${args.code}`);
    const url = await ctx.storage.getUrl(args.storageId);
    await ctx.db.patch("lessons", video._id, { mediaUrl: url! });
    await ctx.db.patch("units", unit._id, { files: { video: true, noteText: unit.files?.noteText ?? true, notePdf: unit.files?.notePdf ?? false } });
    return `${args.code}: attached to "${video.title}"`;
  },
});

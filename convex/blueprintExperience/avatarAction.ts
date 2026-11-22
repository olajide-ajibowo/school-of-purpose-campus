"use node";

import { v } from "convex/values";
import OpenAI from "openai";
import { internalAction } from "../_generated/server";
import { internal } from "../_generated/api";
import { buildAvatarPrompt } from "./prompt.ts";
import { aiBaseUrl, aiModels } from "../lib/ai.ts";

export const run = internalAction({
  args: { experienceId: v.id("blueprintExperiences") },
  handler: async (ctx, args): Promise<null> => {
    const fail = async (message: string) => {
      await ctx.runMutation(internal.blueprintExperience.experience.failAvatar, { experienceId: args.experienceId, message });
      return null;
    };
    const data = await ctx.runQuery(internal.blueprintExperience.experience.getForRun, { experienceId: args.experienceId });
    if (!data) return null;
    try {
      const openai = new OpenAI({ baseURL: aiBaseUrl(), apiKey: process.env.AI_API_KEY });
      const response = await openai.images.generate({
        model: aiModels.image(),
        prompt: buildAvatarPrompt(data.answers),
        quality: "medium",
        size: "1024x1024",
        n: 1,
      });
      const b64 = response.data?.[0]?.b64_json;
      if (!b64) return await fail("The image service returned no picture. Please try again.");
      const storageId = await ctx.storage.store(new Blob([Buffer.from(b64, "base64")], { type: "image/png" }));
      await ctx.runMutation(internal.blueprintExperience.experience.finishAvatar, { experienceId: args.experienceId, storageId });
      return null;
    } catch (error) {
      console.error("Avatar generation failed", error);
      return await fail("We could not create your visual just now. Please try again in a moment.");
    }
  },
});

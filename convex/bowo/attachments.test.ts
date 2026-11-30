import { convexTest } from "convex-test";
import { beforeEach, describe, expect, it, vi } from "vitest";

// BOWO AI only takes messages once the AI key is set.
beforeEach(() => { vi.stubEnv("AI_API_KEY", "test-key"); });
import schema from "../schema.ts";
import { api } from "../_generated/api.js";
import { modules } from "../test.setup.ts";
import { ruleFor } from "./attachments.ts";

async function setup() {
  const t = convexTest(schema, modules);
  const aId = await t.run(async (ctx) => {
    const id = await ctx.db.insert("users", { tokenIdentifier: "test|a", role: "student", bowoConsentAt: "2026-11-01T00:00:00.000Z" });
    await ctx.db.insert("users", { tokenIdentifier: "test|b", role: "student", bowoConsentAt: "2026-11-01T00:00:00.000Z" });
    return id;
  });
  const store = () => t.run((ctx) => ctx.storage.store(new Blob([new Uint8Array(100)])));
  return { t, aId, store, a: t.withIdentity({ tokenIdentifier: "test|a" }), b: t.withIdentity({ tokenIdentifier: "test|b" }) };
}

describe("BOWO attachment rules", () => {
  it("accepts images, PDFs, text and voice notes from every major browser, and nothing else", () => {
    expect(ruleFor("image/jpeg")?.kind).toBe("image");
    expect(ruleFor("application/pdf")?.kind).toBe("file");
    expect(ruleFor("text/plain; charset=utf-8")?.kind).toBe("file");
    expect(ruleFor("audio/webm;codecs=opus")?.kind).toBe("audio");
    expect(ruleFor("audio/mp4")?.kind).toBe("audio");
    expect(ruleFor("video/webm")?.kind).toBe("audio");
    expect(ruleFor("image/svg+xml")).toBeNull();
    expect(ruleFor("application/x-msdownload")).toBeNull();
    expect(ruleFor(undefined)).toBeNull();
    expect(ruleFor("image/png")!.maxBytes).toBeLessThanOrEqual(5 * 1024 * 1024);
  });
});

describe("BOWO attachments", () => {
  it("refuses empty messages and files the student did not upload", async () => {
    const { t, aId, a, b, store } = await setup();
    await expect(a.mutation(api.bowo.conversations.start, { text: "  " })).rejects.toThrow(/write a message or add a file/);
    const theirs = await store();
    await t.run((ctx) => ctx.db.insert("bowoUploads", { userId: aId, storageId: theirs }));
    await expect(b.mutation(api.bowo.attachments.claimUpload, { storageId: theirs })).rejects.toThrow(/someone else/);
    await expect(b.mutation(api.bowo.conversations.start, { text: "hi", attachments: [{ storageId: theirs, name: "x.png" }] })).rejects.toThrow(/did not finish uploading/);
    const unclaimed = await store();
    await expect(a.mutation(api.bowo.conversations.start, { text: "hi", attachments: [{ storageId: unclaimed, name: "x.png" }] })).rejects.toThrow(/did not finish uploading/);
  });

  it("returns a link for each attachment and deletes the files with the conversation", async () => {
    const { t, aId, a, store } = await setup();
    const storageId = await store();
    const conversationId = await t.run(async (ctx) => {
      await ctx.db.insert("bowoUploads", { userId: aId, storageId });
      const id = await ctx.db.insert("bowoConversations", { userId: aId, title: "Voice note", stage: "begin", pending: false, updatedAt: new Date().toISOString() });
      await ctx.db.insert("bowoMessages", { conversationId: id, role: "user", content: "", attachments: [{ storageId, kind: "audio", name: "voice-note.webm", contentType: "audio/webm", size: 100 }] });
      return id;
    });
    const view = await a.query(api.bowo.conversations.get, { conversationId });
    expect(view?.messages[0]?.attachments?.[0]?.url).toBeTruthy();
    await a.mutation(api.bowo.conversations.remove, { conversationId });
    expect(await t.run((ctx) => ctx.storage.get(storageId))).toBeNull();
    expect(await t.run((ctx) => ctx.db.query("bowoUploads").collect())).toHaveLength(0);
  });
});

import { convexTest } from "convex-test";
import { beforeEach, describe, expect, it, vi } from "vitest";

// BOWO AI only takes messages once the AI key is set.
beforeEach(() => { vi.stubEnv("AI_API_KEY", "test-key"); });
import schema from "../schema.ts";
import { api } from "../_generated/api.js";
import { modules } from "../test.setup.ts";

describe("BOWO AI consent", () => {
  it("blocks messages until the student consents, and again after withdrawal", async () => {
    const t = convexTest(schema, modules);
    await t.run((ctx) => ctx.db.insert("users", { tokenIdentifier: "test|a", role: "student" }));
    const a = t.withIdentity({ tokenIdentifier: "test|a" });

    expect((await a.query(api.bowo.consent.status, {})).consentedAt).toBeNull();
    await expect(a.mutation(api.bowo.conversations.start, { text: "hi" })).rejects.toThrow(/agree/);

    await a.mutation(api.bowo.consent.accept, {});
    expect((await a.query(api.bowo.consent.status, {})).consentedAt).toBeTruthy();
    await expect(a.mutation(api.bowo.conversations.start, { text: "hi" })).resolves.toBeTruthy();

    await a.mutation(api.bowo.consent.withdraw, { confirm: true });
    await expect(a.mutation(api.bowo.conversations.start, { text: "again" })).rejects.toThrow(/agree/);
  });
});

describe("BOWO AI before the AI key is set", () => {
  it("does not take messages", async () => {
    vi.stubEnv("AI_API_KEY", "");
    const t = convexTest(schema, modules);
    expect(await t.query(api.bowo.availability.status, {})).toEqual({ ready: false });
  });
});

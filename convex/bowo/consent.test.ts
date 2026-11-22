import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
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

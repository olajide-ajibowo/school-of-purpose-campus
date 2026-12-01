import { convexTest } from "convex-test";
import { describe, expect, it, vi } from "vitest";
import schema from "../schema.ts";
import { api, internal } from "../_generated/api.js";
import { modules } from "../test.setup.ts";

describe("account deletion", () => {
  it("closes the account at once, then erases only that student's data after 14 days", async () => {
    vi.useFakeTimers();
    const t = convexTest(schema, modules);
    const ids = await t.run(async (ctx) => {
      const gone = await ctx.db.insert("users", { role: "student", email: "gone@x.com", name: "Gone" });
      const stays = await ctx.db.insert("users", { role: "student", email: "stays@x.com", name: "Stays" });
      const admin = await ctx.db.insert("users", { role: "admin", email: "a@x.com" });
      for (const u of [gone, stays]) {
        await ctx.db.insert("notifications", { userId: u, category: "messages", title: "t", body: "b", link: "/", read: false });
        const c = await ctx.db.insert("bowoConversations", { userId: u, title: "c", stage: "s", pending: false, updatedAt: "2026-01-01" });
        await ctx.db.insert("bowoMessages", { conversationId: c, role: "user", content: "hi" });
      }
      await ctx.db.insert("payments", { userId: gone, offeringType: "certificate", provider: "offline", reference: "r1", amount: 500000, currency: "NGN", status: "success", kind: "oneOff", createdAt: "2026-12-01" });
      return { gone, stays, admin };
    });
    const student = t.withIdentity({ subject: `${ids.gone}|s1` });

    await expect(student.mutation(api.account.deletion.request, { confirm: "nope", removeCertificate: false })).rejects.toThrow(/DELETE/);
    await student.mutation(api.account.deletion.request, { confirm: "delete", removeCertificate: false });
    // Treated as signed out, but the closed-account screen can still read its date.
    expect(await student.query(api.users.myProfile, {})).toBeNull();
    expect(await student.query(api.account.deletion.status, {})).not.toBeNull();
    // Too early: nothing is erased.
    expect(await t.mutation(internal.account.deletion.eraseDue, {})).toBe(0);

    await t.run(async (ctx) => ctx.db.patch("users", ids.gone, { deletionRequestedAt: new Date(Date.now() - 15 * 86400000).toISOString() }));
    expect(await t.mutation(internal.account.deletion.eraseDue, {})).toBe(1);
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    await t.run(async (ctx) => {
      expect(await ctx.db.get(ids.gone)).toBeNull();
      expect(await ctx.db.get(ids.stays)).not.toBeNull();
      const notes = await ctx.db.query("notifications").collect();
      expect(notes.some((n) => n.userId === ids.gone)).toBe(false);
      expect(notes.some((n) => n.userId === ids.stays)).toBe(true);
      expect(notes.some((n) => n.userId === ids.admin)).toBe(true); // staff were told
      const convs = await ctx.db.query("bowoConversations").collect();
      expect(convs.map((c) => c.userId)).toEqual([ids.stays]);
      expect((await ctx.db.query("bowoMessages").collect()).length).toBe(1);
      expect((await ctx.db.query("payments").collect()).length).toBe(1); // financial records kept
    });
    vi.useRealTimers();
  });

  it("can be restored within the 14 days", async () => {
    const t = convexTest(schema, modules);
    const id = await t.run(async (ctx) => ctx.db.insert("users", { role: "student", email: "back@x.com" }));
    const s = t.withIdentity({ subject: `${id}|s1` });
    await s.mutation(api.account.deletion.request, { confirm: "DELETE", removeCertificate: true });
    expect(await t.mutation(internal.account.deletion.restore, { email: "back@x.com" })).toMatch(/Restored/);
    expect(await s.query(api.users.myProfile, {})).not.toBeNull();
  });
});

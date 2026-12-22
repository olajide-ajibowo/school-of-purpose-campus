import { convexTest } from "convex-test";
import { afterEach, describe, expect, it, vi } from "vitest";
import schema from "./schema.ts";
import { api } from "./_generated/api.js";
import { modules } from "./test.setup.ts";

async function setup() {
  const t = convexTest(schema, modules);
  const id = await t.run(async (ctx) => {
    await ctx.db.insert("users", { tokenIdentifier: "test|admin", role: "admin" });
    return await ctx.db.insert("volunteerApplications", { role: "media", name: "Tolu Ade", email: "tolu@example.com", whatsapp: "+234 801 000 0000", connection: "Student", answers: {}, status: "new" });
  });
  return { t, id, admin: t.withIdentity({ tokenIdentifier: "test|admin" }) };
}

describe("volunteer shortlist email", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  it("emails the applicant once when shortlisted", async () => {
    vi.stubEnv("RESEND_API_KEY", "test");
    const sent: { to: string[]; subject: string }[] = [];
    vi.stubGlobal("fetch", vi.fn(async (_url: string, init: RequestInit) => { sent.push(JSON.parse(init.body as string)); return new Response("{}", { status: 200 }); }));
    vi.useFakeTimers();
    const { t, id, admin } = await setup();
    await admin.mutation(api.vacancies.setStatus, { id, status: "shortlisted" });
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ to: ["tolu@example.com"], subject: "You've been shortlisted: Social Media & Marketing Lead" });
    const row = await t.run((ctx) => ctx.db.get("volunteerApplications", id));
    expect(row?.shortlistEmailedAt).toBeTypeOf("number");
    await admin.mutation(api.vacancies.setStatus, { id, status: "new" });
    await admin.mutation(api.vacancies.setStatus, { id, status: "shortlisted" });
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect(sent).toHaveLength(1);
    vi.useRealTimers();
  });

  it("emails a polite decline once, inviting them to reapply", async () => {
    vi.stubEnv("RESEND_API_KEY", "test");
    const sent: { to: string[]; subject: string; text: string }[] = [];
    vi.stubGlobal("fetch", vi.fn(async (_url: string, init: RequestInit) => { sent.push(JSON.parse(init.body as string)); return new Response("{}", { status: 200 }); }));
    vi.useFakeTimers();
    const { t, id, admin } = await setup();
    await admin.mutation(api.vacancies.setStatus, { id, status: "declined" });
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect(sent).toHaveLength(1);
    expect(sent[0]!.subject).toBe("Your volunteer application: Social Media & Marketing Lead");
    expect(sent[0]!.text).toMatch(/apply again in future, or to apply for any other role/);
    await admin.mutation(api.vacancies.setStatus, { id, status: "new" });
    await admin.mutation(api.vacancies.setStatus, { id, status: "declined" });
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect(sent).toHaveLength(1);
    expect((await t.run((ctx) => ctx.db.get("volunteerApplications", id)))?.declineEmailedAt).toBeTypeOf("number");
    vi.useRealTimers();
  });
});

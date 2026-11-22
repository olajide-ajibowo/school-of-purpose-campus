import { internalMutation } from "../_generated/server";
import type { MutationCtx } from "../_generated/server";
import type { Id } from "../_generated/dataModel.d.ts";

// Stage 5 wording and Scripture corrections, approved in the school's curriculum brief.
// Each rule is a literal find/replace so only the exact wrong wording changes.
type Rule = [find: string, replace: string];

export const TEXT_RULES: Rule[] = [
  ["Nazarenes", "Nazirites"],
  ["Nazarene", "Nazirite"],
  ["Scripture tells us in John 4:18", "Scripture tells us in Luke 4:18"],
  ["\"The earth is groaning…\" Genesis\n1:26. KJV.", "\"The earth is groaning…\" Romans\n8:19-22."],
  ["Scripture says “the earth is groaning for the manifestation\nof the sons of God”.", "Scripture says “the earth is groaning for the manifestation\nof the sons of God” (Romans 8:19-22)."],
  ["Jeremiah 29:11 (AMP)", "Jeremiah 29:11 (NIV)"],
  ["Psalm 23:1. NIV.", "Psalm 23:1. KJV."],
  ["if purpose is the lock,\ntalent is the key. Talent allows you to manifest your purpose.", "if purpose is the lock,\ncalling is the key, and talent is an aid of destiny. Talent helps you manifest your purpose."],
  ["Matthew 5:3-18", "Matthew 5:3"],
  ["Matt 5:3-18", "Matt 5:3"],
  ["Routine audit complete, 30-day rebuilt routine", "A routine audit and the first 28 days of a 12-week rebuild"],
  ["30-day rebuilt routine", "a routine audit and the first 28 days of a 12-week rebuild"],
];

// Bare "John 3:24" (not already "1 John 3:24") becomes "1 John 3:24".
const BARE_JOHN_324 = /(?<![123]\s?)John 3:24/g;
// "John 4:18" is Luke 4:18 (the Spirit of the Lord is upon me). "1 John 4:18" is a different verse and is left alone.
const BARE_JOHN_418 = /(?<![123]\s?)John 4:18/g;

export function fixText(s: string): string {
  let out = s;
  for (const [find, replace] of TEXT_RULES) out = out.split(find).join(replace);
  return out.replace(BARE_JOHN_324, "1 John 3:24").replace(BARE_JOHN_418, "Luke 4:18");
}

// The Bible itself is never edited: only the School's own books are corrected.
const BIBLE_TITLE = /holy bible/i;

const fixList = (xs: string[]) => xs.map(fixText);

type Change = { table: string; id: string; field: string; before: unknown };

async function patchIfChanged<T extends Record<string, unknown>>(changes: Change[], table: string, id: string, field: string, before: unknown, after: unknown, apply: (v: T) => Promise<void>, patch: T) {
  if (JSON.stringify(before) === JSON.stringify(after)) return;
  changes.push({ table, id, field, before });
  await apply(patch);
}

async function saveBackup(ctx: MutationCtx, changes: Change[]): Promise<Id<"curriculumBackups">> {
  const counts: Record<string, number> = {};
  for (const c of changes) counts[c.table] = (counts[c.table] ?? 0) + 1;
  return await ctx.db.insert("curriculumBackups", {
    label: "Before Stage 5 wording and Scripture fixes (original text of every changed field)",
    createdAt: new Date().toISOString(),
    counts,
    data: JSON.stringify(changes),
  });
}

export const run = internalMutation({
  args: {},
  handler: async (ctx): Promise<{ backupId: Id<"curriculumBackups"> | null; changed: number; byTable: Record<string, number> }> => {
    const changes: Change[] = [];

    for (const c of await ctx.db.query("courses").take(500)) {
      for (const field of ["outcome", "description", "title"] as const) {
        const before = c[field];
        if (typeof before !== "string") continue;
        await patchIfChanged(changes, "courses", c._id, field, before, fixText(before), (p) => ctx.db.patch("courses", c._id, p), { [field]: fixText(before) });
      }
    }
    for (const u of await ctx.db.query("units").take(500)) {
      const scriptures = u.scriptures.map((s) => ({ ...s, ref: fixText(s.ref) }));
      await patchIfChanged(changes, "units", u._id, "scriptures", u.scriptures, scriptures, (p) => ctx.db.patch("units", u._id, p), { scriptures });
      if (u.learn) await patchIfChanged(changes, "units", u._id, "learn", u.learn, fixText(u.learn), (p) => ctx.db.patch("units", u._id, p), { learn: fixText(u.learn) });
    }
    for (const q of await ctx.db.query("questionBank").take(3000)) {
      await patchIfChanged(changes, "questionBank", q._id, "prompt", q.prompt, fixText(q.prompt), (p) => ctx.db.patch("questionBank", q._id, p), { prompt: fixText(q.prompt) });
      if (q.options) await patchIfChanged(changes, "questionBank", q._id, "options", q.options, fixList(q.options), (p) => ctx.db.patch("questionBank", q._id, p), { options: fixList(q.options) });
    }
    for (const l of await ctx.db.query("lessons").take(2000)) {
      await patchIfChanged(changes, "lessons", l._id, "body", l.body, fixText(l.body), (p) => ctx.db.patch("lessons", l._id, p), { body: fixText(l.body) });
    }
    // BOWO AI's book passages, so its answers quote the corrected references.
    for (const source of await ctx.db.query("knowledgeSources").take(50)) {
      if (BIBLE_TITLE.test(source.title)) continue;
      for (const k of await ctx.db.query("knowledgeChunks").withIndex("by_source", (q) => q.eq("sourceId", source._id)).take(1000)) {
        await patchIfChanged(changes, "knowledgeChunks", k._id, "text", k.text, fixText(k.text), (p) => ctx.db.patch("knowledgeChunks", k._id, p), { text: fixText(k.text) });
      }
    }

    const byTable: Record<string, number> = {};
    for (const c of changes) byTable[c.table] = (byTable[c.table] ?? 0) + 1;
    const backupId = changes.length ? await saveBackup(ctx, changes) : null;
    return { backupId, changed: changes.length, byTable };
  },
});

import { v } from "convex/values";
import { internalAction, internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import type { TableNames } from "./_generated/dataModel";

// One-off steps run right after the data from the old Hercules platform is imported.
// Run in order:  npx convex run migration:start '{"oldOrigin":"https://hearty-okapi-897.convex.cloud"}'
// then check:    npx convex run migration:checkLinks

const PAGE = 100;

// Tables whose documents may hold links to files on the old backend.
const LINK_TABLES = ["lessons", "courseResources", "uploadVersions", "resources", "staffAssets", "bowoUploads", "bowoMessages", "announcements", "books", "units"] as const;

function rewrite(value: unknown, from: string, to: string): { value: unknown; changed: boolean } {
  if (typeof value === "string") return value.includes(from) ? { value: value.split(from).join(to), changed: true } : { value, changed: false };
  if (Array.isArray(value)) {
    let changed = false;
    const out = value.map((x) => {
      const r = rewrite(x, from, to);
      changed ||= r.changed;
      return r.value;
    });
    return { value: out, changed };
  }
  if (value && typeof value === "object") {
    let changed = false;
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(value)) {
      const r = rewrite(x, from, to);
      changed ||= r.changed;
      out[k] = r.value;
    }
    return { value: out, changed };
  }
  return { value, changed: false };
}

export const start = internalMutation({
  args: { oldOrigin: v.string() },
  handler: async (ctx, args) => {
    // Emails are matched in lower case by the new sign-in.
    for (const u of await ctx.db.query("users").take(5000)) {
      const email = u.email?.trim().toLowerCase();
      if (email && email !== u.email) await ctx.db.patch("users", u._id, { email });
    }
    await ctx.scheduler.runAfter(0, internal.migration.rewriteLinks, { oldOrigin: args.oldOrigin, table: 0, cursor: null });
    return null;
  },
});

export const rewriteLinks = internalMutation({
  args: { oldOrigin: v.string(), table: v.number(), cursor: v.union(v.string(), v.null()) },
  handler: async (ctx, args) => {
    const name = LINK_TABLES[args.table];
    if (!name) return null;
    const newOrigin = (process.env.CONVEX_CLOUD_URL ?? "").replace(/\/$/, "");
    const from = args.oldOrigin.replace(/\/$/, "");
    const page = await ctx.db.query(name as TableNames).paginate({ cursor: args.cursor, numItems: PAGE });
    for (const doc of page.page) {
      const { _id, _creationTime, ...fields } = doc as Record<string, unknown> & { _id: string; _creationTime: number };
      const r = rewrite(fields, from, newOrigin);
      if (r.changed) await ctx.db.replace(_id as never, r.value as never);
    }
    const next = page.isDone ? { table: args.table + 1, cursor: null } : { table: args.table, cursor: page.continueCursor };
    await ctx.scheduler.runAfter(0, internal.migration.rewriteLinks, { oldOrigin: args.oldOrigin, ...next });
    return null;
  },
});

export const fileLinks = internalQuery({
  args: {},
  handler: async (ctx) => {
    const origin = (process.env.CONVEX_CLOUD_URL ?? "").replace(/\/$/, "");
    const links = new Set<string>();
    for (const l of await ctx.db.query("lessons").take(2000)) if (l.mediaUrl?.startsWith(origin)) links.add(l.mediaUrl);
    for (const r of await ctx.db.query("courseResources").take(2000)) if (r.url.startsWith(origin)) links.add(r.url);
    return [...links];
  },
});

// Opens every lesson and resource file link and reports any that no longer work.
export const checkLinks = internalAction({
  args: {},
  handler: async (ctx): Promise<{ checked: number; broken: string[] }> => {
    const links = await ctx.runQuery(internal.migration.fileLinks, {});
    const broken: string[] = [];
    for (const url of links) {
      const res = await fetch(url, { method: "HEAD" }).catch(() => null);
      if (!res || !res.ok) broken.push(url);
    }
    return { checked: links.length, broken };
  },
});

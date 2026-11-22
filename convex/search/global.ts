import { v } from "convex/values";
import { query } from "../_generated/server";
import { getViewer, isStaffRole } from "../lib/auth.ts";
import { canSee, hasActiveEnrolment } from "../library/resources.ts";
import { courseIsLive } from "../lib/visibility.ts";

export type SearchHit = {
  kind: "course" | "resource" | "teaching" | "class" | "post";
  id: string;
  title: string;
  subtitle: string;
  link: string;
};

const PER_GROUP = 5;
const MIN_LEN = 2;

const matches = (term: string, ...fields: (string | undefined)[]): boolean =>
  fields.some((f) => f?.toLowerCase().includes(term));

const snippet = (text: string, max = 90): string => {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > max ? `${flat.slice(0, max)}...` : flat;
};

// One query powers the campus-wide search box. Each group is bounded and respects
// the same visibility rules as its own page.
export const all = query({
  args: { term: v.string() },
  handler: async (ctx, args): Promise<SearchHit[]> => {
    const me = await getViewer(ctx);
    const term = args.term.trim().toLowerCase();
    if (!me || term.length < MIN_LEN) return [];
    const staff = isStaffRole(me.role);

    const [courses, resources, teachingHits, enrolments, postHits, blocks] = await Promise.all([
      ctx.db.query("courses").take(300),
      ctx.db.query("resources").order("desc").take(300),
      ctx.db.query("devotions").withSearchIndex("search_body", (q) => q.search("body", term)).take(PER_GROUP),
      ctx.db.query("enrolments").withIndex("by_user", (q) => q.eq("userId", me._id)).take(20),
      ctx.db
        .query("squarePosts")
        .withSearchIndex("search_body", (q) => q.search("body", term).eq("hidden", false))
        .take(PER_GROUP),
      ctx.db.query("squareBlocks").withIndex("by_blocker", (q) => q.eq("blockerId", me._id)).take(200),
    ]);

    const enrolled = staff || (await hasActiveEnrolment(ctx, me._id));

    // Title matches for devotions are not covered by the body search index.
    const recentDevotions = await ctx.db.query("devotions").order("desc").take(100);
    const teachings = [
      ...teachingHits,
      ...recentDevotions.filter((d) => matches(term, d.title, d.scripture)),
    ].filter((d, i, arr) => arr.findIndex((x) => x._id === d._id) === i);

    const cohortIds = enrolments.filter((e) => e.status === "active" || e.status === "completed").map((e) => e.cohortId);
    const sessionLists = await Promise.all(
      cohortIds.map((cohortId) =>
        ctx.db
          .query("sessions")
          .withIndex("by_cohort_and_startsAt", (q) => q.eq("cohortId", cohortId))
          .order("desc")
          .take(100),
      ),
    );

    const blocked = new Set(blocks.map((b) => b.blockedId));

    const hits: SearchHit[] = [
      ...courses
        .filter((c) => (staff || courseIsLive(c)) && matches(term, c.title, c.description))
        .slice(0, PER_GROUP)
        .map((c) => ({ kind: "course" as const, id: c._id, title: c.title, subtitle: snippet(c.description), link: `/learn/${c._id}` })),
      ...resources
        .filter((r) => canSee(r, staff, enrolled) && matches(term, r.title, r.author, r.category, r.description))
        .slice(0, PER_GROUP)
        .map((r) => ({
          kind: "resource" as const,
          id: r._id,
          title: r.title,
          subtitle: [r.author, r.category].filter(Boolean).join(" · "),
          link: `/library?q=${encodeURIComponent(r.title)}`,
        })),
      ...teachings.slice(0, PER_GROUP).map((d) => ({
        kind: "teaching" as const,
        id: d._id,
        title: d.title,
        subtitle: d.scripture || snippet(d.body),
        link: "/campus/chapel",
      })),
      ...sessionLists
        .flat()
        .filter((s) => matches(term, s.title, s.lecturerName, s.notes))
        .slice(0, PER_GROUP)
        .map((s) => ({ kind: "class" as const, id: s._id, title: s.title, subtitle: s.startsAt, link: `/classes/${s._id}` })),
      ...postHits
        .filter((p) => !blocked.has(p.authorId))
        .map((p) => ({ kind: "post" as const, id: p._id, title: snippet(p.body, 70), subtitle: "Student Square", link: "/square" })),
    ];
    return hits;
  },
});

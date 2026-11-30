// Read-only health check of the live content (no student personal data, counts only).
import { internalQuery } from "../_generated/server.js";

const host = (u?: string) => { try { return u ? new URL(u).host : "none"; } catch { return "bad-url"; } };
const tally = (xs: string[]) => xs.reduce<Record<string, number>>((m, x) => ((m[x] = (m[x] ?? 0) + 1), m), {});
const smell = (s?: string) => !!s && /hercules|lorem|todo|xxx|placeholder|\[your/i.test(s);

export const run = internalQuery({
  args: {},
  handler: async (ctx) => {
    const programmes = await ctx.db.query("programmes").take(100);
    const courses = await ctx.db.query("courses").take(500);
    const lessons = await ctx.db.query("lessons").take(4000);
    const units = await ctx.db.query("units").take(2000);
    const cohorts = await ctx.db.query("cohorts").take(100);
    const resources = await ctx.db.query("resources").take(1000);
    const content = await ctx.db.query("siteContent").take(1000);
    const sessions = await ctx.db.query("sessions").take(2000);
    const users = await ctx.db.query("users").take(5000);
    const settings = await ctx.db.query("schoolSettings").first();
    const exams = await ctx.db.query("exams").take(1000);
    const now = new Date().toISOString();

    const live = courses.filter((c) => !c.draft && c.section !== "archive");
    const perCourse = live.map((c) => {
      const ls = lessons.filter((l) => l.courseId === c._id && !l.draft);
      const us = units.filter((u) => u.courseId === c._id);
      return {
        programme: programmes.find((p) => p._id === c.programmeId)?.title,
        code: c.code ?? "-", title: c.title, section: c.section ?? "-",
        lessons: ls.length,
        kinds: tally(ls.map((l) => l.kind)),
        thinReading: ls.filter((l) => l.kind === "reading" && l.body.trim().length < 300).map((l) => l.title).slice(0, 5),
        mediaMissing: ls.filter((l) => l.kind !== "reading" && !l.mediaUrl).map((l) => `${l.kind}: ${l.title}`).slice(0, 5),
        mediaHosts: tally(ls.filter((l) => l.mediaUrl).map((l) => host(l.mediaUrl))),
        unitsDraft: us.filter((u) => u.status === "draft").length,
        unitsNoVideo: us.filter((u) => u.status === "published" && u.files && !u.files.video).length,
        pendingVerses: us.reduce((n, u) => n + u.scriptures.filter((s) => s.pending).length, 0),
        smells: ls.filter((l) => smell(l.body) || smell(l.title) || smell(l.mediaUrl)).map((l) => l.title).slice(0, 5),
        noDescription: !c.description.trim(),
      };
    });

    return {
      programmes: programmes.map((p) => ({
        title: p.title, published: p.isPublished, archived: !!p.archived, pricing: p.pricing ? `${p.pricing.accessType} ${p.pricing.priceNgn}` : "free",
        courses: live.filter((c) => c.programmeId === p._id).length,
        lessons: lessons.filter((l) => live.some((c) => c._id === l.courseId && c.programmeId === p._id) && !l.draft).length,
        cohorts: cohorts.filter((c) => c.programmeId === p._id).map((c) => `${c.name} ${c.startDate}..${c.endDate} open=${c.isOpen} cap=${c.capacity}`),
      })),
      draftCourses: courses.filter((c) => c.draft).map((c) => `${c.code ?? ""} ${c.title}`),
      perCourse,
      resources: {
        published: resources.filter((r) => r.published && !r.archived).length,
        noFileOrLink: resources.filter((r) => r.published && !r.storageId && !r.url).map((r) => r.title),
        noCover: resources.filter((r) => r.published && !r.coverStorageId).length,
        linkHosts: tally(resources.filter((r) => r.url).map((r) => host(r.url))),
        kinds: tally(resources.filter((r) => r.published).map((r) => r.kind)),
        smells: resources.filter((r) => smell(r.title) || smell(r.description) || smell(r.url)).map((r) => r.title),
      },
      siteContent: { keys: content.length, smells: content.filter((c) => smell(c.text)).map((c) => c.key), externalImages: content.filter((c) => c.text && /^https?:\/\//.test(c.text)).map((c) => `${c.key}: ${host(c.text)}`) },
      sessions: {
        total: sessions.length,
        upcoming: sessions.filter((s) => s.startsAt > now).length,
        upcomingNoLink: sessions.filter((s) => s.startsAt > now && !s.meetingUrl).length,
        perCohort: tally(sessions.map((s) => cohorts.find((c) => c._id === s.cohortId)?.name ?? "?")),
        next: sessions.filter((s) => s.startsAt > now).sort((a, b) => a.startsAt.localeCompare(b.startsAt)).slice(0, 5).map((s) => `${s.startsAt} ${s.title}`),
      },
      users: { total: users.length, roles: tally(users.map((u) => u.role ?? "student")), oldHerculesLogins: users.filter((u) => u.tokenIdentifier).length, noName: users.filter((u) => !u.name && !u.displayName).length, imageHosts: tally(users.filter((u) => u.image).map((u) => host(u.image))) },
      settings: settings ? { email: !!settings.email, phone: !!settings.phone, whatsapp: !!settings.whatsapp, address: !!settings.address, rc: !!settings.rcNumber, handbook: !!settings.handbookStorageId } : null,
      exams: { total: exams.length, published: exams.filter((e) => e.published).length, retired: exams.filter((e) => e.retired).length },
    };
  },
});

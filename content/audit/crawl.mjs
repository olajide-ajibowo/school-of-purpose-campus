// Live audit of the public pages: node crawl.mjs (needs playwright + @axe-core/playwright).
import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { mkdirSync, writeFileSync } from "node:fs";
const BASE = "https://schoolofpurposeglobal.com";
const PAGES = ["/certificate/sample", "/", "/about", "/admissions", "/contact", "/help", "/policies", "/policies/privacy", "/policies/terms", "/policies/payments",
  "/policies/acceptable-use", "/policies/digital-resources", "/policies/donations", "/verify", "/verify/NOT-A-CODE", "/signin", "/dashboard", "/no-such-page"];
const ONLY = process.env.ONLY;
const VIEWS = [
  { name: "phone", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { name: "desktop", viewport: { width: 1440, height: 900 } },
];
mkdirSync("shots", { recursive: true });
const report = [];
const links = new Set();
const browser = await chromium.launch();
for (const view of ONLY ? VIEWS.filter((v) => v.name === "desktop") : VIEWS) for (const scheme of ONLY ? ["light"] : ["light", "dark"]) {
  const ctx = await browser.newContext({ ...view, colorScheme: scheme });
  await ctx.addInitScript((s) => { try { localStorage.setItem("theme", s); localStorage.setItem(`sop-admission-popup-x`, "0"); } catch {} }, scheme);
  for (const path of ONLY ? ONLY.split(",") : PAGES) {
    const page = await ctx.newPage();
    const errors = [], failed = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 300)));
    page.on("pageerror", (e) => errors.push("PAGEERROR " + String(e).slice(0, 300)));
    page.on("requestfailed", (r) => failed.push(`${r.url().slice(0, 150)} ${r.failure()?.errorText}`));
    page.on("response", (r) => r.status() >= 400 && failed.push(`${r.status()} ${r.url().slice(0, 150)}`));
    const t0 = Date.now();
    let status = 0;
    try { status = (await page.goto(BASE + path, { waitUntil: "networkidle", timeout: 45000 }))?.status() ?? 0; } catch (e) { errors.push("GOTO " + e.message.slice(0, 200)); }
    await page.waitForTimeout(3500);
    const ms = Date.now() - t0;
    const info = await page.evaluate(() => {
      const hOver = [...document.querySelectorAll("body *")].filter((el) => { const r = el.getBoundingClientRect(); return r.right > window.innerWidth + 2 && r.width > 0 && getComputedStyle(el).position !== "fixed"; }).slice(0, 5).map((el) => `${el.tagName}.${String(el.className).slice(0, 60)}`);
      const imgs = [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src.slice(0, 120));
      const as = [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href"));
      const text = document.body.innerText;
      const smells = ["lorem", "TODO", "Hercules", "undefined", "NaN", "[object", "coming soon", "placeholder"].filter((w) => text.toLowerCase().includes(w.toLowerCase()));
      return { title: document.title, overflowX: document.documentElement.scrollWidth > window.innerWidth + 2, hOver, brokenImgs: imgs, links: as, smells, h1: [...document.querySelectorAll("h1")].map((h) => h.innerText.slice(0, 80)), words: text.split(/\s+/).length };
    });
    info.links.filter((h) => h && h.startsWith("/")).forEach((h) => links.add(h.split("#")[0].split("?")[0]));
    let axe = [];
    if (view.name === "phone") {
      try { const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze(); axe = r.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, ex: v.nodes.slice(0, 2).map((n) => n.target.join(" ") + " :: " + (n.failureSummary || "").slice(0, 160)) })); } catch (e) { axe = [{ id: "axe-failed", ex: [e.message.slice(0, 100)] }]; }
    }
    const file = `shots/${view.name}-${scheme}${path.replace(/\//g, "_") || "_home"}.png`;
    await page.screenshot({ path: file, fullPage: true }).catch(() => {});
    report.push({ path, view: view.name, scheme, status, ms, finalUrl: page.url(), ...info, links: undefined, errors, failed: [...new Set(failed)], axe });
    await page.close();
  }
  await ctx.close();
}
// internal links found on pages
const linkResults = [];
const ctx = await browser.newContext();
for (const l of links) {
  const r = await ctx.request.get(BASE + l).catch(() => null);
  linkResults.push({ link: l, status: r?.status() ?? 0 });
}
await browser.close();
writeFileSync("report.json", JSON.stringify({ report, linkResults }, null, 1));
console.log("done", report.length, "page views,", links.size, "links");

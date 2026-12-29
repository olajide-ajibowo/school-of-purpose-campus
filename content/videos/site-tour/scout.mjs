// Signs in as the tour demo student and saves a screenshot plus the clickable text of each page,
// so the tour script can name real buttons. Output: /tmp/scout/<name>.jpg and /tmp/scout/<name>.json
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import puppeteer from "puppeteer-core";
const SITE = "https://schoolofpurposeglobal.com";
const NS = "httpsreliablecorgi987euwest1convexcloud";
const tokens = JSON.parse(execFileSync("npx", ["convex", "run", "review/tourDemo:session", "{}"], { encoding: "utf8" }));
mkdirSync("/tmp/scout", { recursive: true });
const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const pages = process.argv[2].split(",");
for (const signedIn of [false, true]) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 1280, height: 720 });
  if (signedIn) {
    await page.goto(SITE + "/robots.txt");
    await page.evaluate((ns, t) => { localStorage.setItem(`__convexAuthJWT_${ns}`, t.token); localStorage.setItem(`__convexAuthRefreshToken_${ns}`, t.refreshToken); }, NS, tokens);
  }
  for (const p of pages) {
    const [flag, path] = p.split(":");
    if ((flag === "in") !== signedIn) continue;
    await page.goto(SITE + path, { waitUntil: "networkidle2", timeout: 60000 }).catch(() => {});
    await new Promise((r) => setTimeout(r, 4000));
    const name = (flag + path).replace(/[^a-z0-9]+/gi, "_");
    await page.screenshot({ path: `/tmp/scout/${name}.jpg`, type: "jpeg", quality: 70, fullPage: true });
    const info = await page.evaluate(() => ({
      url: location.href,
      title: document.title,
      h: [...document.querySelectorAll("h1,h2,h3")].map((e) => e.textContent.trim()).filter(Boolean).slice(0, 40),
      clickable: [...document.querySelectorAll("a,button,[role=tab],input,textarea,select")].map((e) => {
        const r = e.getBoundingClientRect();
        return { tag: e.tagName, text: (e.innerText || e.getAttribute("aria-label") || e.getAttribute("placeholder") || "").trim().slice(0, 60), href: e.getAttribute("href"), y: Math.round(r.top + scrollY), x: Math.round(r.left), w: Math.round(r.width) };
      }).filter((c) => c.w > 0).slice(0, 150),
    }));
    writeFileSync(`/tmp/scout/${name}.json`, JSON.stringify(info, null, 1));
    console.log(name, info.title);
  }
  await ctx.close();
}
await browser.close();

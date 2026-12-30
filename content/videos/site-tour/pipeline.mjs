// Records the website tour as the demo student: narration first (so each scene knows its length),
// then a live screen recording of each scene with a guiding cursor, then captions, chapter cards
// and one final video. Runs in GitHub Actions (Chrome, ffmpeg). Output in /tmp/tourout.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import puppeteer from "puppeteer-core";

const here = import.meta.dirname;
const T = JSON.parse(readFileSync(join(here, "tour.json"), "utf8"));
const SITE = "https://schoolofpurposeglobal.com";
const NS = "httpsreliablecorgi987euwest1convexcloud";
const OUT = "/tmp/tourout";
const W = "/tmp/tourwork";
mkdirSync(OUT, { recursive: true });
mkdirSync(W, { recursive: true });
const only = process.env.ONLY ? process.env.ONLY.split(",").map(Number) : null; // chapter numbers, for test runs

const sh = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 26, ...opts }).trim();
const convex = (fn, args) => sh("npx", ["convex", "run", fn, JSON.stringify(args)]);
const dur = (f) => Number(sh("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(...a);

// ---------- 1. Narration ----------
const scenes = [];
T.chapters.forEach((ch, ci) => {
  if (only && !only.includes(ci)) return;
  ch.scenes.forEach((s, si) => scenes.push({ ...s, ci, si, id: `c${String(ci).padStart(2, "0")}s${si}` }));
});
for (const s of scenes) {
  s.audio = join(W, `${s.id}.mp3`);
  if (!existsSync(s.audio)) {
    const url = JSON.parse(convex("review/lessonVideos:speak", { text: s.say, voice: T.voice }));
    sh("curl", ["-sSfL", url, "-o", s.audio]);
  }
  s.len = dur(s.audio);
  log("narration", s.id, s.len.toFixed(1) + "s");
}

convex("review/tourDemo:setup", {});
// ---------- 2. Browser with the guiding cursor ----------
const OVERLAY = `(() => {
  const g = Storage.prototype.getItem; Storage.prototype.getItem = function (k) { return String(k).startsWith('sop-admission-popup-') ? String(Date.now()) : g.call(this, k); };
  const css = \`#tour-cur{position:fixed;left:0;top:0;width:30px;height:30px;z-index:2147483647;pointer-events:none;transition:transform .85s cubic-bezier(.45,.05,.25,1);filter:drop-shadow(0 3px 5px rgba(0,0,0,.35))}
  #tour-ring{position:fixed;z-index:2147483646;pointer-events:none;border:3px solid #F2B705;border-radius:14px;box-shadow:0 0 0 6px rgba(242,183,5,.22);opacity:0;transition:all .45s ease}
  .tour-rip{position:fixed;z-index:2147483646;pointer-events:none;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;background:rgba(91,42,134,.45);animation:tourrip .6s ease-out forwards}
  @keyframes tourrip{to{transform:scale(4.5);opacity:0}}
  html{scrollbar-width:none} ::-webkit-scrollbar{display:none}\`;
  const add = () => {
    if (document.getElementById('tour-cur')) return;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const c = document.createElement('div'); c.id = 'tour-cur';
    c.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30"><path d="M4 2l15 11-6.5 1.2 3.8 7.3-2.7 1.4-3.8-7.3L4 20z" fill="#fff" stroke="#2a1740" stroke-width="1.4" stroke-linejoin="round"/></svg>';
    const p = JSON.parse(sessionStorage.getItem('tourCur') || '[640,360]');
    c.style.transition = 'none'; c.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px)';
    document.body.appendChild(c); requestAnimationFrame(() => { c.style.transition = ''; });
    const r = document.createElement('div'); r.id = 'tour-ring'; document.body.appendChild(r);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
  new MutationObserver(() => { if (!document.getElementById('tour-cur')) add(); }).observe(document.documentElement, { childList: true });
})();`;

const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required", "--hide-scrollbars"] });

async function newPage(signedIn) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
  await page.emulateTimezone("Africa/Lagos");
  await page.evaluateOnNewDocument(OVERLAY);
  if (!signedIn) {
    await page.goto(SITE + "/", { waitUntil: "networkidle2", timeout: 45000 }).catch(() => {});
    await sleep(3000);
    await page.evaluate(() => { const b = [...document.querySelectorAll("button")].find((e) => /maybe later/i.test(e.innerText)); b?.click(); });
    await sleep(800);
  }
  if (signedIn) {
    const t = JSON.parse(convex("review/tourDemo:session", {}));
    await page.goto(SITE + "/robots.txt");
    await page.evaluate((ns, t) => {
      localStorage.setItem(`__convexAuthJWT_${ns}`, t.token);
      localStorage.setItem(`__convexAuthRefreshToken_${ns}`, t.refreshToken);
    }, NS, t);
  }
  return page;
}

// Finds the element a step points at and scrolls it into view. Returns its box, or null.
async function locate(page, st) {
  return page.evaluate((st) => {
    const text = st.hl ?? st.click ?? st.hover ?? st.scrollTo;
    const root = st.sel ? document.querySelector(st.sel) ?? document : document;
    const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 2 && r.height > 2 && cs.visibility !== "hidden" && cs.display !== "none" && !e.closest("#tour-cur"); };
    const norm = (s) => (s || "").replace(/\s+/g, " ").trim().toLowerCase();
    const want = norm(text);
    let cands;
    if (st.placeholder) cands = [...root.querySelectorAll("input,textarea")].filter((e) => norm(e.placeholder).includes(want));
    else if (st.aria) cands = [...root.querySelectorAll("[aria-label],[title]")].filter((e) => norm(e.getAttribute("aria-label") || e.getAttribute("title")).includes(want));
    else if (st.tab) cands = [...root.querySelectorAll("[role=tab],button")].filter((e) => norm(e.innerText).includes(want));
    else {
      const all = [...root.querySelectorAll("a,button,[role=tab],[role=button],label,h1,h2,h3,h4,p,span,div,li,summary")];
      cands = all.filter((e) => st.exact ? norm(e.innerText) === want : norm(e.innerText).includes(want));
      // Prefer the smallest matching element, clickable first.
      const clickable = cands.filter((e) => e.matches("a,button,[role=tab],[role=button],summary"));
      if (clickable.length && (st.click || st.hover)) cands = clickable;
    }
    if (!cands.filter(vis).length) cands = [...root.querySelectorAll("input,textarea,[aria-label],[title]")].filter((e) => norm(e.placeholder || e.getAttribute("aria-label") || e.getAttribute("title")).includes(want));
    cands = cands.filter(vis).sort((a, b) => a.getBoundingClientRect().width * a.getBoundingClientRect().height - b.getBoundingClientRect().width * b.getBoundingClientRect().height);
    const el = cands[0];
    if (!el) return null;
    const r0 = el.getBoundingClientRect();
    if (r0.top < 80 || r0.bottom > innerHeight - 90) el.scrollIntoView({ block: "center", behavior: "smooth" });
    window.__tourEl = el;
    return true;
  }, st);
}
const box = (page) => page.evaluate(() => { const r = window.__tourEl.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });

async function moveTo(page, b) {
  const x = Math.round(b.x + Math.min(b.w / 2, 60)), y = Math.round(b.y + b.h / 2);
  await page.evaluate((x, y) => { const c = document.getElementById("tour-cur"); if (c) c.style.transform = `translate(${x - 4}px,${y - 2}px)`; sessionStorage.setItem("tourCur", JSON.stringify([x - 4, y - 2])); }, x, y);
  await sleep(900);
  return { x, y };
}
async function ring(page, b, on = true) {
  await page.evaluate((b, on) => { const r = document.getElementById("tour-ring"); if (!r) return; Object.assign(r.style, { left: b.x - 8 + "px", top: b.y - 6 + "px", width: b.w + 16 + "px", height: b.h + 12 + "px", opacity: on ? "1" : "0" }); }, b, on);
}

async function step(page, st) {
  try {
    if (st.go) {
      await page.goto(SITE + st.go, { waitUntil: "networkidle2", timeout: 45000 }).catch(() => {});
      // The web host sometimes shows a short "Checking your browser" page first; wait for the real page.
      for (let i = 0; i < 30; i++) { const chk = await page.evaluate(() => /checking your browser/i.test(document.body?.innerText ?? "")).catch(() => true); if (!chk) break; await sleep(1000); }
      await page.waitForNetworkIdle({ idleTime: 500, timeout: 15000 }).catch(() => {});
      await sleep(600); return;
    }
    if (st.wait) { await sleep(st.wait); return; }
    if (st.key) { await page.keyboard.press(st.key); await sleep(400); return; }
    if (st.scroll) { await page.evaluate((d) => window.scrollBy({ top: d, behavior: "smooth" }), st.scroll); await sleep(1100); return; }
    if (st.blur) { await page.addStyleTag({ content: `${st.blur}{filter:blur(9px)!important}` }); return; }
    if (st.type) { await page.keyboard.type(st.type, { delay: 85 }); await sleep(500); return; }
    if (st.clear) { await page.keyboard.down("Control"); await page.keyboard.press("A"); await page.keyboard.up("Control"); await page.keyboard.press("Backspace"); await sleep(400); return; }
    if (st.play || st.pause) {
      const ok = await page.evaluate((play) => { const v = document.querySelector("video"); if (!v) return false; v.muted = true; v.scrollIntoView({ block: "center", behavior: "smooth" }); if (play) v.play(); else v.pause(); return true; }, !!st.play);
      if (!ok) log("  no video"); await sleep(900); return;
    }
    if (st.hlVerse) {
      await page.evaluate(() => { window.__tourEl = [...document.querySelectorAll("main p, main span, main div")].find((e) => /^1\s?In the beginning/.test(e.innerText.trim())) ?? null; });
      const has = await page.evaluate(() => !!window.__tourEl);
      if (!has) return;
      const b = await box(page); await moveTo(page, b); await ring(page, b); await sleep(1500); await ring(page, b, false); return;
    }
    if (st.ask) {
      const sel = "textarea, input:not([type]), input[type=text], [contenteditable=true]";
      const b = await page.evaluate((sel) => { const e = [...document.querySelectorAll(sel)].filter((e) => e.getBoundingClientRect().width > 100).pop(); if (!e) return null; e.scrollIntoView({ block: "center" }); window.__tourEl = e; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }, sel);
      if (!b) { log("  no chat box"); return; }
      const p = await moveTo(page, b); await page.mouse.click(p.x, p.y); await page.keyboard.type(st.ask, { delay: 70 }); await sleep(500); await page.keyboard.press("Enter"); return;
    }
    const found = await locate(page, st);
    if (!found) { log("  not found:", JSON.stringify(st)); return; }
    await sleep(950);
    const b = await box(page);
    const p = await moveTo(page, b);
    if (st.click) {
      await page.evaluate((x, y) => { const d = document.createElement("div"); d.className = "tour-rip"; d.style.left = x + "px"; d.style.top = y + "px"; document.body.appendChild(d); setTimeout(() => d.remove(), 700); }, p.x, p.y);
      await page.mouse.click(p.x, p.y);
      await sleep(900);
    } else if (st.hl) {
      await ring(page, b); await sleep(1300); await ring(page, b, false);
    }
  } catch (e) { log("  step failed", JSON.stringify(st), String(e).slice(0, 160)); }
}

// ---------- 3. Record each scene ----------
let page = null, pageSignedIn = null;
for (const s of scenes) {
  const ch = T.chapters[s.ci];
  if (!page || pageSignedIn !== ch.signedIn) { if (page) await page.browserContext().close(); page = await newPage(ch.signedIn); pageSignedIn = ch.signedIn; }
  const steps = [...s.steps];
  if (steps[0]?.go) { await step(page, steps.shift()); await sleep(1200); }
  const total = (s.len + 0.9) * 1000;
  s.video = join(W, `${s.id}.webm`);
  const rec = await page.screencast({ path: s.video });
  const t0 = Date.now();
  for (const st of steps) {
    if (st.at != null) { const due = st.at * s.len * 1000 - (Date.now() - t0); if (due > 0) await sleep(due); }
    const ts = Date.now(); await step(page, st); const dt = Date.now() - ts; if (dt > 4000) log("  slow step", dt + "ms", JSON.stringify(st).slice(0, 80));
  }
  const left = total - (Date.now() - t0);
  if (left > 0) await sleep(left);
  await rec.stop();
  s.recLen = (Date.now() - t0) / 1000;
  log("recorded", s.id, s.recLen.toFixed(1) + "s");
}
await browser.close();

// ---------- 4. Captions, chapter cards, final video ----------
const FPS = 30;
const enc = ["-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-r", String(FPS)];
const assTime = (t) => { const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), sec = (t % 60).toFixed(2).padStart(5, "0"); return `${h}:${String(m).padStart(2, "0")}:${sec}`; };
function chunks(text) {
  const out = [];
  for (const s of text.split(/(?<=[.!?:])\s+/)) {
    if (s.length <= 84) { out.push(s); continue; }
    let cur = "";
    for (const w of s.split(" ")) { if ((cur + " " + w).trim().length > 70 && cur) { out.push(cur.trim()); cur = w; } else cur += " " + w; }
    if (cur.trim()) out.push(cur.trim());
  }
  return out;
}
const ASS_HEAD = `[Script Info]\nScriptType: v4.00+\nPlayResX: 1920\nPlayResY: 1080\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: Cap,Noto Sans,46,&H00FFFFFF,&H00FFFFFF,&H00401A3B,&H22401A3B,0,0,0,0,100,100,0,0,3,16,0,2,160,160,60,1\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n`;

const parts = [];
let clock = 0;
const chapterMarks = [];
async function card(ci) {
  const ch = T.chapters[ci];
  const png = join(W, `card${ci}.png`), mp4 = join(W, `card${ci}.mp4`);
  const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
  const p = await b.newPage();
  await p.setViewport({ width: 1920, height: 1080 });
  await p.setContent(`<html><body style="margin:0;width:1920px;height:1080px;display:flex;flex-direction:column;justify-content:center;padding:0 180px;box-sizing:border-box;font-family:'Noto Sans',sans-serif;background:radial-gradient(1200px 700px at 85% 10%,#e6d8f5 0,transparent 60%),radial-gradient(900px 600px at 5% 95%,#d8f3df 0,transparent 60%),#faf7f2;color:#2a1740">
    <div style="font-size:34px;letter-spacing:.02em;color:#5B2A86;font-weight:600">School of Purpose · Campus tour</div>
    <div style="font-size:112px;font-weight:800;line-height:1.05;margin-top:22px">${ch.title}</div>
    <div style="font-size:44px;color:#5c4a70;margin-top:26px">${ch.sub}</div></body></html>`);
  await p.screenshot({ path: png });
  await b.close();
  sh("ffmpeg", ["-y", "-v", "error", "-framerate", String(FPS), "-i", png, "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono", "-vf", "format=yuv420p,loop=-1:1,trim=duration=2.8,fade=in:0:12,fade=out:st=2.4:d=0.4", "-t", "2.8", ...enc, "-c:a", "aac", "-b:a", "128k", "-shortest", mp4]);
  return mp4;
}
let lastCi = -1;
for (const s of scenes) {
  if (s.ci !== lastCi) { const c = await card(s.ci); parts.push(c); chapterMarks.push(`${assTime(clock).slice(0, 7)} ${T.chapters[s.ci].title}`); clock += 2.8; lastCi = s.ci; }
  const L = s.len + 0.9;
  const ass = join(W, `${s.id}.ass`);
  const cs = chunks(s.say);
  const total = cs.reduce((a, c) => a + c.length, 0);
  let t = 0.1;
  const lines = cs.map((c) => { const d = (c.length / total) * (s.len - 0.1); const l = `Dialogue: 0,${assTime(t)},${assTime(t + d)},Cap,,0,0,0,,${c.replace(/,/g, "\\,").replace(/\{/g, "(")}`; t += d; return l; });
  writeFileSync(ass, ASS_HEAD + lines.map((l) => l.replace(/\\,/g, ",")).join("\n") + "\n");
  const mp4 = join(W, `${s.id}.mp4`);
  sh("ffmpeg", ["-y", "-v", "error", "-i", s.video, "-i", s.audio, "-filter_complex",
    `[0:v]fps=${FPS},scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0xfaf7f2,tpad=stop_mode=clone:stop_duration=10,trim=duration=${L.toFixed(2)},subtitles=${ass},fade=in:0:8[v];[1:a]apad,atrim=duration=${L.toFixed(2)},aresample=24000[a]`,
    "-map", "[v]", "-map", "[a]", ...enc, "-c:a", "aac", "-b:a", "128k", "-ac", "1", mp4]);
  parts.push(mp4);
  clock += L;
}
writeFileSync(join(W, "list.txt"), parts.map((p) => `file '${p}'`).join("\n"));
sh("ffmpeg", ["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", join(W, "list.txt"), "-c", "copy", "-movflags", "+faststart", join(OUT, "campus-tour.mp4")]);
{ const f = join(OUT, "campus-tour.mp4"); const { size } = (await import("node:fs")).statSync(f); if (size > 95e6) { sh("ffmpeg", ["-y", "-v", "error", "-i", f, "-c:v", "libx264", "-preset", "veryfast", "-crf", "29", "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", join(W, "small.mp4")]); sh("mv", [join(W, "small.mp4"), f]); } }
writeFileSync(join(OUT, "chapters.txt"), chapterMarks.join("\n") + "\n");
// A few stills to check the result.
for (const [i, t] of [0.2, 0.35, 0.5, 0.65, 0.8].entries()) sh("ffmpeg", ["-y", "-v", "error", "-ss", String(clock * t), "-i", join(OUT, "campus-tour.mp4"), "-frames:v", "1", "-vf", "scale=960:-1", join(OUT, `still${i}.jpg`)]);
log("done", clock.toFixed(1) + "s");

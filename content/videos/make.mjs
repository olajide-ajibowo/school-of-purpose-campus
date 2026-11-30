// Builds one lesson video: narrated slides with captions, in the School of Purpose lesson-video style.
// node make.mjs <lesson.json> <audioDir with s0.mp3, s1.mp3...> <out.mp4>
// Needs: Google Chrome, ffmpeg/ffprobe, and `npm i puppeteer-core lucide-static` next to this file.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const here = dirname(fileURLToPath(import.meta.url));
const [lessonPath, audioDir, outPath] = process.argv.slice(2);
const L = JSON.parse(readFileSync(lessonPath, "utf8"));
const work = resolve(`/tmp/vid-${L.code}`);
mkdirSync(work, { recursive: true });

const icon = (name, size = 64, color = "#4a1d6e") =>
  readFileSync(join(here, "node_modules/lucide-static/icons", `${name}.svg`), "utf8")
    .replace(/width="24"/, `width="${size}"`).replace(/height="24"/, `height="${size}"`)
    .replace(/stroke="currentColor"/, `stroke="${color}"`).replace(/stroke-width="2"/, `stroke-width="1.8"`);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const dur = (f) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], { encoding: "utf8" }).trim());

// Caption chunks: whole sentences, split further when long.
function chunks(text) {
  const sentences = text.match(/[^.!?]+[.!?]+["”]?|[^.!?]+$/g).map((s) => s.trim()).filter(Boolean);
  const out = [];
  for (const s of sentences) {
    if (s.length <= 95) { out.push(s); continue; }
    const clauses = s.split(/(?<=[,;:])\s+/);
    if (clauses.length > 1 && clauses.every((c) => c.length <= 95)) {
      let cur = "";
      for (const c of clauses) { if ((cur + " " + c).trim().length > 95 && cur) { out.push(cur.trim()); cur = c; } else cur += " " + c; }
      out.push(cur.trim());
      continue;
    }
    const words = s.split(" ");
    let cur = "";
    for (const w of words) {
      if ((cur + " " + w).trim().length > 80 && cur) { out.push(cur.trim()); cur = w; } else cur += " " + w;
    }
    if (cur.trim()) out.push(cur.trim());
  }
  return out;
}

const CSS = `
@font-face{font-family:Fraunces;src:url(file://${here}/fonts/fraunces.woff2) format("woff2");font-weight:100 900}
@font-face{font-family:Figtree;src:url(file://${here}/fonts/figtree.woff2) format("woff2");font-weight:300 900}
*{box-sizing:border-box;margin:0}
body{width:1920px;height:1080px;overflow:hidden;font-family:Figtree,sans-serif;color:#24123a;background:#f8f6f1;position:relative}
.blob{position:absolute;border-radius:50%;filter:blur(120px);opacity:.35}
.top{position:absolute;top:44px;left:72px;right:72px;display:flex;justify-content:space-between;align-items:center}
.brand{font-family:Fraunces,serif;font-weight:600;font-size:26px;color:#3b1458}
.crumb{font-size:19px;letter-spacing:.12em;text-transform:uppercase;color:#6f6480}
.main{position:absolute;left:200px;right:200px;top:190px;bottom:230px;display:flex;flex-direction:column;justify-content:center;gap:28px}
.kicker{font-size:22px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#2f9e5b}
h1{font-family:Fraunces,serif;font-weight:600;font-size:76px;line-height:1.08;color:#3b1458;letter-spacing:-.01em}
h2{font-family:Fraunces,serif;font-weight:600;font-size:62px;line-height:1.1;color:#3b1458}
.body{font-size:36px;line-height:1.45;color:#3d3150;max-width:1300px}
.chips{display:flex;gap:16px;flex-wrap:wrap}
.chip{background:#ece4f5;color:#4a1d6e;border-radius:999px;padding:12px 28px;font-size:28px;font-weight:600}
.quote{font-family:Fraunces,serif;font-style:italic;font-size:54px;line-height:1.3;color:#2a1640;max-width:1400px}
.ref{font-size:22px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#6a2a8a}
table{border-collapse:separate;border-spacing:0;width:100%;font-size:30px;border-radius:24px;overflow:hidden;box-shadow:0 20px 50px -24px rgba(40,10,60,.35);background:#fff}
th{background:#4a1d6e;color:#fff;text-align:left;padding:22px 30px;font-weight:700}
td{padding:22px 30px;border-top:1px solid #eee6f3;color:#2f2440}
td:first-child{font-weight:700;color:#24123a}
.steps{display:flex;flex-direction:column;gap:22px}
.step{display:flex;align-items:center;gap:24px;font-size:36px;color:#2f2440}
.num{flex:0 0 58px;height:58px;border-radius:50%;background:#2f9e5b;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:28px}
.flow{display:flex;align-items:flex-start;justify-content:space-between;position:relative;margin-top:30px}
.flow:before{content:"";position:absolute;left:110px;right:110px;top:84px;border-top:3px dashed #c8b7da}
.node{position:relative;width:260px;display:flex;flex-direction:column;align-items:center;gap:22px;text-align:center;font-size:30px;font-weight:700;color:#2f2440}
.disc{width:168px;height:168px;border-radius:50%;background:#efe7f7;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 10px #f8f6f1}
.cap{position:absolute;left:50%;bottom:64px;transform:translateX(-50%);max-width:1400px;background:rgba(36,18,58,.88);color:#fff;border-radius:18px;padding:20px 34px;font-size:34px;line-height:1.35;text-align:center}
.title{position:absolute;inset:0;background:linear-gradient(135deg,#2a0f40 0%,#4a1d6e 55%,#7a2a7e 100%);color:#fff}
.title .bign{position:absolute;right:90px;top:20px;font-family:Fraunces,serif;font-size:300px;font-weight:700;color:rgba(255,255,255,.08);line-height:1}
.title .left{position:absolute;left:120px;top:0;bottom:0;width:1000px;display:flex;flex-direction:column;justify-content:center;gap:26px}
.title .eyebrow{font-size:24px;letter-spacing:.18em;text-transform:uppercase;opacity:.85}
.title .eyebrow b{letter-spacing:.24em;margin-right:14px}
.title h1{color:#fff;font-size:96px}
.medal{position:absolute;right:240px;top:50%;transform:translateY(-50%);width:520px;height:520px;border-radius:50%;background:radial-gradient(circle,#fff 0 46%,#efe6f7 47% 100%);display:flex;align-items:center;justify-content:center;box-shadow:0 30px 80px -30px rgba(0,0,0,.5)}
.medal .in{width:250px;height:250px;border-radius:50%;background:#fbf8ff;display:flex;align-items:center;justify-content:center;border:3px solid #e4d6f1}
.next{margin-top:10px;font-size:28px;color:#6f6480}
.next b{color:#3b1458}
`;

function slide(scene, caption) {
  const crumb = `Lesson ${esc(L.code)} · ${esc(L.title)}`;
  const blobs = `<div class="blob" style="width:700px;height:700px;background:#b98ee0;right:-200px;top:-260px"></div><div class="blob" style="width:600px;height:600px;background:#8ee6a8;left:-220px;bottom:-260px"></div>`;
  const cap = caption ? `<div class="cap">${esc(caption)}</div>` : "";
  if (scene.type === "title") {
    return `<div class="title"><div class="bign">${String(L.lesson).padStart(2, "0")}</div>
      <div class="left"><div style="font-family:Fraunces,serif;font-size:34px;font-weight:600">School of Purpose</div>
      <div class="eyebrow"><b>Awaken</b> Look Up · Course 1.3 · Lesson ${L.lesson}</div><h1>${esc(L.title)}</h1></div>
      <div class="medal"><div class="in">${icon(L.icon, 130, "#4a1d6e")}</div></div></div>${cap}`;
  }
  let inner = "";
  if (scene.type === "point") {
    inner = `<div class="kicker">${esc(scene.kicker)}</div><h1>${esc(scene.heading)}</h1>
      ${scene.chips ? `<div class="chips">${scene.chips.map((c) => `<span class="chip">${esc(c)}</span>`).join("")}</div>` : ""}
      ${scene.body ? `<p class="body">${esc(scene.body)}</p>` : ""}`;
  } else if (scene.type === "quote") {
    inner = `<div class="kicker">${esc(scene.kicker)}</div><h2>${esc(scene.heading)}</h2>
      <p class="quote">“${esc(scene.quote)}”</p><div class="ref">${esc(scene.ref)}</div>`;
  } else if (scene.type === "table") {
    inner = `<div class="kicker">${esc(scene.kicker)}</div><h2>${esc(scene.heading)}</h2>
      <table><tr>${scene.cols.map((c) => `<th>${esc(c)}</th>`).join("")}</tr>${scene.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</table>`;
  } else if (scene.type === "steps" || scene.type === "close") {
    inner = `<div class="kicker">${esc(scene.kicker)}</div><h2>${esc(scene.heading)}</h2>
      <div class="steps">${scene.items.map((t, i) => `<div class="step"><span class="num">${scene.type === "close" ? "✓" : i + 1}</span><span>${esc(t)}</span></div>`).join("")}</div>
      ${scene.next ? `<p class="next">Next: <b>${esc(scene.next)}</b></p>` : ""}`;
  } else if (scene.type === "flow") {
    inner = `<div class="kicker">${esc(scene.kicker)}</div><h2>${esc(scene.heading)}</h2>
      <div class="flow">${scene.items.map((n) => `<div class="node"><div class="disc">${icon(n.icon, 76)}</div>${esc(n.label)}</div>`).join("")}</div>`;
  }
  return `${blobs}<div class="top"><span class="brand">School of Purpose</span><span class="crumb">${crumb}</span></div><div class="main">${inner}</div>${cap}`;
}

const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--no-sandbox", "--allow-file-access-from-files"] });
const page = await browser.newPage();
await page.setViewport({ width: 1920, height: 1080 });

const list = [];
const audio = [];
let n = 0;
for (const [i, scene] of L.scenes.entries()) {
  const mp3 = join(audioDir, `s${i}.mp3`);
  const speech = existsSync(mp3) ? dur(mp3) : scene.narration.split(" ").length / 2.5;
  const lead = 0.35, tail = 0.65;
  const total = speech + lead + tail;
  const parts = chunks(scene.narration);
  const chars = parts.reduce((s, p) => s + p.length, 0);
  for (const [j, p] of parts.entries()) {
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${slide(scene, p)}</body></html>`;
    const file = join(work, `f${String(n).padStart(3, "0")}.png`);
    writeFileSync(join(work, "page.html"), html);
    await page.goto(`file://${join(work, "page.html")}`, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: file });
    let d = speech * (p.length / chars);
    if (j === 0) d += lead;
    if (j === parts.length - 1) d += tail;
    list.push(`file '${file}'\nduration ${d.toFixed(3)}`);
    n++;
  }
  // Each scene's audio, padded to the scene length.
  const padded = join(work, `a${i}.wav`);
  if (existsSync(mp3)) {
    execFileSync("ffmpeg", ["-v", "error", "-y", "-i", mp3, "-af", `adelay=${Math.round(lead * 1000)}:all=1,apad=whole_dur=${total.toFixed(3)}`, "-ar", "44100", "-ac", "2", padded]);
  } else {
    execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo", "-t", total.toFixed(3), padded]);
  }
  audio.push(`file '${padded}'`);
}
await browser.close();
// The concat demuxer needs the last image listed once more.
list.push(list[list.length - 1].split("\n")[0]);
writeFileSync(join(work, "images.txt"), list.join("\n"));
writeFileSync(join(work, "audio.txt"), audio.join("\n"));
execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", join(work, "audio.txt"), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "44100", join(work, "audio.wav")]);
execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", join(work, "images.txt"), "-i", join(work, "audio.wav"),
  "-vf", "fps=30,format=yuv420p", "-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", outPath]);
console.log(`${L.code}: ${outPath} (${n} frames, ${dur(outPath).toFixed(1)}s)`);

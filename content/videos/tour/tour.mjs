// Builds the website guide video in one language: real campus screens with a highlight, heading and captions.
// node tour.mjs <lang> <audioDir with s0.(mp3|wav)...> <out.mp4>
// Needs: Google Chrome, ffmpeg/ffprobe, and puppeteer-core in ../node_modules.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const here = dirname(fileURLToPath(import.meta.url));
const fonts = join(here, "../fonts");
const [lang, audioDir, outPath] = process.argv.slice(2);
const T = JSON.parse(readFileSync(join(here, "tour.json"), "utf8"));
const meta = T.languages[lang];
const work = resolve(`/tmp/tour-${lang}`);
mkdirSync(work, { recursive: true });

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const dur = (f) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], { encoding: "utf8" }).trim());

// Caption chunks: whole sentences (a full stop inside a web address does not end one), split further when long.
function chunks(text) {
  const sentences = text.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
  const out = [];
  for (const s of sentences) {
    if (s.length <= 90) { out.push(s); continue; }
    let cur = "";
    for (const part of s.split(/(?<=,)\s+/)) {
      if (part.length > 90) {
        for (const w of part.split(" ")) {
          if ((cur + " " + w).trim().length > 80 && cur) { out.push(cur.trim()); cur = w; } else cur += " " + w;
        }
        continue;
      }
      if ((cur + " " + part).trim().length > 90 && cur) { out.push(cur.trim()); cur = part; } else cur += " " + part;
    }
    if (cur.trim()) out.push(cur.trim());
  }
  return out;
}

const W = 1640, H = Math.round((W * 674) / 1536), K = W / 1536;
const CSS = `
@font-face{font-family:Fraunces;src:url(file://${fonts}/fraunces.woff2) format("woff2");font-weight:100 900}
@font-face{font-family:Figtree;src:url(file://${fonts}/figtree.woff2) format("woff2");font-weight:300 900}
*{box-sizing:border-box;margin:0}
body{width:1920px;height:1080px;overflow:hidden;font-family:Figtree,"Noto Sans",sans-serif;color:#24123a;background:#f8f6f1;position:relative}
.blob{position:absolute;border-radius:50%;filter:blur(120px);opacity:.35}
.top{position:absolute;top:36px;left:140px;right:140px;display:flex;justify-content:space-between;align-items:baseline}
.brand{font-family:Fraunces,serif;font-weight:600;font-size:26px;color:#3b1458}
.kick{font-size:22px;font-weight:700;color:#2f9e5b}
.kick span{color:#8a7f99;font-weight:600;margin-left:16px}
h2{position:absolute;left:140px;right:140px;top:84px;font-family:Fraunces,"Noto Serif",serif;font-weight:600;font-size:60px;line-height:1.1;color:#3b1458}
.frame{position:absolute;left:140px;top:182px;width:${W}px;border-radius:22px;overflow:hidden;background:#fff;box-shadow:0 40px 90px -40px rgba(40,10,60,.55),0 0 0 1px rgba(60,20,90,.08)}
.bar{height:38px;background:#f1ecf6;display:flex;align-items:center;gap:9px;padding:0 18px}
.bar i{width:13px;height:13px;border-radius:50%;background:#d9cfe4}
.bar b{margin-left:18px;flex:1;max-width:520px;height:24px;border-radius:12px;background:#fff;font:500 15px/24px Figtree,sans-serif;color:#7b6e8c;padding-left:14px}
.shot{position:relative;width:${W}px;height:${H}px}
.shot img{display:block;width:100%;height:100%}
.ring{position:absolute;border:5px solid #34c06a;border-radius:16px;box-shadow:0 0 0 9999px rgba(30,10,50,.30),0 0 30px 4px rgba(52,192,106,.55)}
.cap{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);width:max-content;max-width:1500px;background:rgba(36,18,58,.92);color:#fff;border-radius:18px;padding:16px 32px;font-size:34px;line-height:1.3;text-align:center}
.hero{position:absolute;inset:0;background:linear-gradient(135deg,#2a0f40 0%,#4a1d6e 55%,#7a2a7e 100%);color:#fff}
.hero .glow{position:absolute;width:900px;height:900px;border-radius:50%;background:#3fd17c;filter:blur(200px);opacity:.22;right:-250px;bottom:-350px}
.hero .in{position:absolute;left:160px;right:160px;top:0;bottom:120px;display:flex;flex-direction:column;justify-content:center;gap:30px}
.hero .school{display:flex;align-items:center;gap:22px;font-family:Fraunces,serif;font-size:38px;font-weight:600}
.hero .school img{width:84px;height:84px;border-radius:50%;background:#fff;padding:6px}
.hero .eyebrow{font-size:28px;font-weight:600;color:#9ff0bf}
.hero h1{font-family:Fraunces,"Noto Serif",serif;font-weight:600;font-size:100px;line-height:1.04;max-width:1450px}
.hero .url{align-self:flex-start;background:#3fd17c;color:#1d0b2e;font-weight:800;font-size:46px;border-radius:999px;padding:18px 44px}
`;

const logo = `file://${join(here, "logo.png")}`;
function slide(scene, i, caption) {
  const t = scene.text[lang];
  const cap = caption ? `<div class="cap">${esc(caption)}</div>` : "";
  if (scene.type === "title" || scene.type === "close") {
    return `<div class="hero"><div class="glow"></div><div class="in">
      <div class="school"><img src="${logo}">School of Purpose</div>
      <div class="eyebrow">${esc(scene.type === "title" ? `${meta.guide} · ${meta.name}` : "")}</div>
      <h1>${esc(t.h)}</h1>
      ${scene.type === "close" ? `<div class="url">schoolofpurposeglobal.com/admissions</div>` : ""}
      </div></div>${cap}`;
  }
  const blobs = `<div class="blob" style="width:700px;height:700px;background:#b98ee0;right:-200px;top:-300px"></div><div class="blob" style="width:600px;height:600px;background:#8ee6a8;left:-220px;bottom:-300px"></div>`;
  const [x, y, w, h] = scene.focus.map((v) => v * K);
  const pad = 10;
  const ring = `<div class="ring" style="left:${x - pad}px;top:${y - pad}px;width:${w + pad * 2}px;height:${h + pad * 2}px"></div>`;
  const steps = T.scenes.filter((s) => s.shot).length;
  const n = T.scenes.slice(0, i + 1).filter((s) => s.shot).length;
  return `${blobs}<div class="top"><span class="brand">School of Purpose</span><span class="kick">${esc(scene.kicker)}<span>${esc(meta.step)} ${n} / ${steps}</span></span></div>
    <h2>${esc(t.h)}</h2>
    <div class="frame"><div class="bar"><i></i><i></i><i></i><b>schoolofpurposeglobal.com</b></div>
    <div class="shot"><img src="file://${join(here, "shots", scene.shot + ".jpg")}">${ring}</div></div>${cap}`;
}

// Section labels carry forward until the next one.
let kicker = "";
for (const s of T.scenes) { if (s.text[lang].k) kicker = s.text[lang].k; s.kicker = kicker; }

const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--no-sandbox", "--allow-file-access-from-files"] });
const page = await browser.newPage();
await page.setViewport({ width: 1920, height: 1080 });

const list = [], audio = [];
let n = 0;
for (const [i, scene] of T.scenes.entries()) {
  const t = scene.text[lang];
  const file = ["mp3", "wav"].map((e) => join(audioDir, `s${i}.${e}`)).find(existsSync);
  const speech = file ? dur(file) : t.n.split(" ").length / 2.5;
  const lead = i === 0 ? 0.8 : 0.4, tail = i === T.scenes.length - 1 ? 1.6 : 0.6;
  const total = speech + lead + tail;
  const parts = chunks(t.n);
  const chars = parts.reduce((s, p) => s + p.length, 0);
  for (const [j, p] of parts.entries()) {
    const html = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><style>${CSS}</style></head><body>${slide(scene, i, p)}</body></html>`;
    const png = join(work, `f${String(n).padStart(3, "0")}.png`);
    writeFileSync(join(work, "page.html"), html);
    await page.goto(`file://${join(work, "page.html")}`, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: png });
    let d = speech * (p.length / chars);
    if (j === 0) d += lead;
    if (j === parts.length - 1) d += tail;
    list.push(`file '${png}'\nduration ${d.toFixed(3)}`);
    n++;
  }
  const padded = join(work, `a${i}.wav`);
  if (file) execFileSync("ffmpeg", ["-v", "error", "-y", "-i", file, "-af", `adelay=${Math.round(lead * 1000)}:all=1,apad=whole_dur=${total.toFixed(3)}`, "-ar", "44100", "-ac", "2", padded]);
  else execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo", "-t", total.toFixed(3), padded]);
  audio.push(`file '${padded}'`);
}
await browser.close();
list.push(list[list.length - 1].split("\n")[0]);
writeFileSync(join(work, "images.txt"), list.join("\n"));
writeFileSync(join(work, "audio.txt"), audio.join("\n"));
execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", join(work, "audio.txt"), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "44100", join(work, "audio.wav")]);
execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", join(work, "images.txt"), "-i", join(work, "audio.wav"),
  "-vf", "fps=30,format=yuv420p", "-c:v", "libx264", "-preset", "veryfast", "-crf", "24", "-c:a", "aac", "-b:a", "128k", "-shortest", "-movflags", "+faststart", outPath]);
// A poster image for the player: the title slide.
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", join(work, "f000.png"), "-vf", "scale=1280:-1", "-q:v", "4", outPath.replace(/\.mp4$/, ".jpg")]);
console.log(`${lang}: ${outPath} (${n} frames, ${dur(outPath).toFixed(1)}s)`);

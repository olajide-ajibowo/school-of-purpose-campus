// Runs in GitHub Actions: narration, the video for each language, then upload to the campus.
// node pipeline.mjs <langs e.g. en,yo,ig,fr,es> [publish=true|false]
import { execFileSync } from "node:child_process";
import { readFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
const here = import.meta.dirname;
const [langsArg, publishArg] = process.argv.slice(2);
const publish = publishArg !== "false";
const T = JSON.parse(readFileSync(join(here, "tour.json"), "utf8"));
const run = (fn, args) => execFileSync("npx", ["convex", "run", fn, JSON.stringify(args)], { encoding: "utf8", maxBuffer: 1 << 26 }).trim();
const upload = (file, type) => {
  const url = JSON.parse(run("review/lessonVideos:uploadUrl", {}));
  return JSON.parse(execFileSync("curl", ["-sSf", "-X", "POST", "-H", `Content-Type: ${type}`, "--data-binary", `@${file}`, url], { encoding: "utf8" })).storageId;
};
mkdirSync("/tmp/out", { recursive: true });
for (const lang of langsArg.split(",").map((s) => s.trim()).filter(Boolean)) {
  const audio = `/tmp/tts-${lang}`;
  mkdirSync(audio, { recursive: true });
  if (lang === "yo" || lang === "ig") {
    if (!existsSync(join(audio, "s0.wav"))) execFileSync("python3", [join(here, "mms.py"), lang, audio], { stdio: "inherit" });
  } else {
    for (const [i, s] of T.scenes.entries()) {
      const t = s.text[lang];
      const url = JSON.parse(run("review/lessonVideos:speak", { text: t.say ?? t.n, voice: process.env.VOICE || "nova" }));
      execFileSync("curl", ["-sSfL", url, "-o", join(audio, `s${i}.mp3`)]);
    }
  }
  const out = `/tmp/out/tour-${lang}.mp4`;
  execFileSync("node", [join(here, "tour.mjs"), lang, audio, out], { stdio: "inherit" });
  if (!publish) continue;
  const videoId = upload(out, "video/mp4");
  const posterId = upload(out.replace(/\.mp4$/, ".jpg"), "image/jpeg");
  console.log(run("tour:save", { lang, videoId, posterId }));
}

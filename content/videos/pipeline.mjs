// Runs in GitHub Actions: narration for every scene, then the video, then upload and attach.
// node pipeline.mjs <lesson dir> [attach=true|false]
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const [dir, attachArg] = process.argv.slice(2);
const attach = attachArg !== "false";
const run = (fn, args) => execFileSync("npx", ["convex", "run", fn, JSON.stringify(args)], { encoding: "utf8", maxBuffer: 1 << 26 }).trim();
mkdirSync("/tmp/out", { recursive: true });
for (const f of readdirSync(dir).filter((x) => x.endsWith(".json")).sort()) {
  const L = JSON.parse(readFileSync(join(dir, f), "utf8"));
  const audio = `/tmp/audio-${L.code}`;
  mkdirSync(audio, { recursive: true });
  for (const [i, s] of L.scenes.entries()) {
    const url = JSON.parse(run("review/lessonVideos:speak", { text: s.narration, voice: process.env.VOICE || undefined }));
    execFileSync("curl", ["-sSfL", url, "-o", join(audio, `s${i}.mp3`)]);
  }
  const out = `/tmp/out/${L.code}.mp4`;
  execFileSync("node", [join(import.meta.dirname, "make.mjs"), join(dir, f), audio, out], { stdio: "inherit" });
  if (!attach) continue;
  const uploadUrl = JSON.parse(run("review/lessonVideos:uploadUrl", {}));
  const res = execFileSync("curl", ["-sSf", "-X", "POST", "-H", "Content-Type: video/mp4", "--data-binary", `@${out}`, uploadUrl], { encoding: "utf8" });
  const { storageId } = JSON.parse(res);
  console.log(run("review/lessonVideos:attach", { code: L.code, storageId }));
}

// Uploads each episode in manifest.json to Convex storage and posts it to the Chapel (Bible Study tab).
// Run from the app folder (needs the convex CLI and CONVEX_DEPLOY_KEY): node publish.mjs <audio dir>
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
const dir = process.argv[2];
const run = (fn, args) =>
  execFileSync("npx", ["convex", "run", fn, JSON.stringify(args)], { encoding: "utf8", maxBuffer: 1 << 26 }).trim();
const items = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
let added = 0;
for (const it of items) {
  if (!it.refresh && JSON.parse(run("campus/chapel:audioExists", { title: it.title }))) {
    console.log("already in the Chapel:", it.title);
    continue;
  }
  const url = JSON.parse(run("campus/chapel:audioUploadUrl", {}));
  const res = execFileSync("curl", ["-sSf", "-X", "POST", "-H", "Content-Type: audio/mpeg", "--data-binary", `@${join(dir, it.file)}`, url], { encoding: "utf8" });
  const { storageId } = JSON.parse(res);
  run("campus/chapel:addAudio", { title: it.title, scripture: it.scripture, body: it.body, book: it.book, seq: it.seq, audioId: storageId });
  console.log("posted:", it.title);
  added++;
}
console.log(`Done. ${added} new episode(s) posted.`);

// Posts each episode in manifest.json to the Chapel (Bible Study tab). Only the text goes to the backend:
// small copies of the MP3s are put on the "bible-audio" branch by small.sh and served by the website.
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
  run("campus/chapel:addAudio", { title: it.title, scripture: it.scripture, body: it.body, book: it.book, seq: it.seq });
  console.log("posted:", it.title);
  added++;
}
console.log(`Done. ${added} new episode(s) posted.`);

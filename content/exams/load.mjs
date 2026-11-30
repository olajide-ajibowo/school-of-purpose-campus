// Loads the approved question sets: node content/exams/load.mjs (needs CONVEX_DEPLOY_KEY).
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
const dir = new URL(".", import.meta.url).pathname;
const run = (fn, args = {}) => {
  const out = execFileSync("npx", ["convex", "run", fn, JSON.stringify(args)], { encoding: "utf8", maxBuffer: 1 << 26 });
  console.log(fn, out.trim().slice(0, 2000));
};
run("exams/load:retireOld");
for (const f of readdirSync(dir).filter((f) => /^\d\.\d\.json$/.test(f)).sort()) {
  const d = JSON.parse(readFileSync(dir + f, "utf8"));
  run("exams/load:loadSet", { code: d.code, kind: "classwork", questions: d.classwork });
  run("exams/load:loadSet", { code: d.code, kind: "assignment", questions: d.assignment });
}
for (const n of [1, 2, 3, 4]) {
  const d = JSON.parse(readFileSync(`${dir}final${n}.json`, "utf8"));
  run("exams/load:loadSet", { phase: n, kind: "final", questions: d.final });
}
if (process.env.PUBLISH === "true") run("exams/load:publishNew");

// After the build, writes a copy of index.html for each public page with that page's own
// title, description and picture, so links shared on WhatsApp and social media preview properly.
// .htaccess serves dist/<page>.html for /<page> when the file exists.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const SITE = "https://schoolofpurposeglobal.com";
const src = readFileSync("src/components/route-meta.tsx", "utf8");
const block = src.slice(src.indexOf("const ROUTE_META"), src.indexOf("\n};", src.indexOf("const ROUTE_META")));
const base = readFileSync("dist/index.html", "utf8");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const field = (body, name) => {
  const m = body.match(new RegExp(`${name}:\\s*\\n?\\s*"((?:[^"\\\\]|\\\\.)*)"`));
  return m ? JSON.parse(`"${m[1]}"`) : undefined;
};

let n = 0;
for (const m of block.matchAll(/"(\/[a-z0-9/-]+)":\s*\{([\s\S]*?)\n  \}/g)) {
  const [, path, body] = m;
  const title = field(body, "title");
  const description = field(body, "description");
  if (!title || !description) continue;
  const share = field(body, "shareTitle") ?? `${title} | School of Purpose`;
  const image = SITE + (field(body, "image") ?? "/brand/og-image.jpg");
  const set = (html, re, value) => html.replace(re, (_, a, b) => `${a}${esc(value)}${b}`);
  let html = base;
  html = set(html, /(<title>)[^<]*(<\/title>)/, `${title} | School of Purpose`);
  html = set(html, /(<meta name="description" content=")[^"]*(")/, description);
  html = set(html, /(<meta property="og:title" content=")[^"]*(")/, share);
  html = set(html, /(<meta name="twitter:title" content=")[^"]*(")/, share);
  html = set(html, /(<meta property="og:description" content=")[^"]*(")/, description);
  html = set(html, /(<meta name="twitter:description" content=")[^"]*(")/, description);
  html = set(html, /(<meta property="og:url" content=")[^"]*(")/, SITE + path);
  html = set(html, /(<meta property="og:image" content=")[^"]*(")/, image);
  html = set(html, /(<meta name="twitter:image" content=")[^"]*(")/, image);
  // Each page's own heading and summary, readable before the app loads (the home page text is only for "/").
  html = html.replace(/<!--seo-start-->[\s\S]*?<!--seo-end-->/, `<!--seo-start--><main style="max-width:720px;margin:48px auto;padding:0 20px;font-family:Arial,sans-serif;color:#2a1740"><h1>${esc(title)} | School of Purpose Global</h1><p>${esc(description)}</p><p><a href="/">School of Purpose Global home</a></p></main><!--seo-end-->`);
  const out = `dist${path}.html`;
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
  n++;
}
console.log(`page previews: ${n} pages`);

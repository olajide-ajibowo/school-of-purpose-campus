import puppeteer from "puppeteer-core";
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox", "--allow-file-access-from-files"] });
const p = await b.newPage();
await p.goto("file://" + process.cwd() + "/handbook.html", { waitUntil: "networkidle0" });
await p.evaluateHandle("document.fonts.ready");
await p.pdf({
  path: "School-of-Purpose-Student-Handbook.pdf", format: "A4", printBackground: true, preferCSSPageSize: true,
  displayHeaderFooter: true, headerTemplate: "<span></span>",
  footerTemplate: '<div style="width:100%;font-family:Helvetica,Arial;font-size:8px;color:#8a8096;padding:0 20mm;display:flex;justify-content:space-between"><span>School of Purpose · Student Handbook</span><span class="pageNumber"></span></div>',
});
await b.close();

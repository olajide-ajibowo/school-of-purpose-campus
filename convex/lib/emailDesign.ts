// The design of the school's engagement emails (welcome series, Monday Letter, Purpose Hour).
// Plain inline-styled HTML tables, so it renders the same in Gmail, Outlook and phone mail apps.

const site = () => ((typeof process !== "undefined" ? process.env.SITE_URL : undefined) ?? "https://schoolofpurposeglobal.com").replace(/\/$/, "");
export const link = (path: string) => (path.startsWith("http") ? path : `${site()}${path}`);

export function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

const SANS = "Arial,Helvetica,sans-serif";
const SERIF = "Georgia,'Times New Roman',serif";
const INK = "#2b2233";
const PLUM = "#2a0f40";
const MUTED = "#6f6679";

// The dark hero with the school's rainbow arc. kicker is a small italic line, e.g. "Welcome, Grace."
export function hero(o: { kicker?: string; title: string; sub?: string }): string {
  const arc = `<table width="100%" cellpadding="0" cellspacing="0" style="margin-top:30px"><tr><td align="right" style="line-height:0">
    <div style="width:220px;height:110px;border-radius:220px 220px 0 0;border:10px solid #f5b83d;border-bottom:0;box-sizing:border-box;display:inline-block;position:relative">
      <div style="position:absolute;left:13px;right:13px;top:13px;bottom:0;border-radius:200px 200px 0 0;border:10px solid #ff8a3d;border-bottom:0"></div>
      <div style="position:absolute;left:36px;right:36px;top:36px;bottom:0;border-radius:160px 160px 0 0;border:10px solid #3fd17c;border-bottom:0"></div>
    </div></td></tr></table>`;
  return `<tr><td style="background:#1c0a2e;padding:0"><table width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:38px 44px 0;background:#1c0a2e;background-image:radial-gradient(circle at 85% 0%,#7b3fb8 0%,rgba(123,63,184,0) 55%),radial-gradient(circle at 0% 100%,#2f9e6b 0%,rgba(47,158,107,0) 45%)">
    <table cellpadding="0" cellspacing="0"><tr>
      <td><img src="${site()}/favicon-192.png" width="30" height="30" alt="" style="display:block;border-radius:50%"></td>
      <td style="padding-left:10px;font-family:${SANS};font-size:13px;font-weight:bold;color:#ffffff;letter-spacing:.4px">SCHOOL OF PURPOSE</td></tr></table>
    ${o.kicker ? `<p style="margin:40px 0 0;font-family:${SERIF};font-size:15px;font-style:italic;color:#9ff0bf">${esc(o.kicker)}</p>` : `<div style="height:40px"></div>`}
    <h1 style="margin:8px 0 0;font-family:${SERIF};font-weight:normal;font-size:40px;line-height:1.1;color:#ffffff">${esc(o.title)}</h1>
    ${o.sub ? `<p style="margin:16px 0 0;font-family:${SANS};font-size:16px;line-height:1.6;color:#d8cbe6">${esc(o.sub)}</p>` : ""}
    ${arc}
  </td></tr></table></td></tr>`;
}

// Body text. Each string is a paragraph; **bold** and *italic* are allowed.
export function letter(paragraphs: string[]): string {
  const fmt = (p: string) => esc(p).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>").replace(/\n/g, "<br>");
  return `<tr><td style="padding:34px 44px 4px;font-family:${SANS};font-size:16px;line-height:1.7;color:${INK}">
    ${paragraphs.map((p) => `<p style="margin:0 0 14px">${fmt(p)}</p>`).join("")}</td></tr>`;
}

export function label(text: string, color = "#2f9e6b"): string {
  return `<tr><td style="padding:18px 44px 8px;font-family:${SANS};font-size:12px;font-weight:bold;letter-spacing:1.2px;color:${color}">${esc(text.toUpperCase())}</td></tr>`;
}

// A short vertical journey: TODAY / TOMORROW / SUNDAY …
export function timeline(steps: { when: string; title: string; body: string; accent?: "done" | "next" | "live"; linkText?: string; href?: string }[]): string {
  const dot = (a?: string) => a === "live" ? `<div style="width:14px;height:14px;border-radius:50%;background:#ff4d6d;margin-top:4px"></div>`
    : a === "next" ? `<div style="width:14px;height:14px;border-radius:50%;background:#3fd17c;margin-top:4px"></div>`
    : `<div style="width:14px;height:14px;border-radius:50%;border:2px solid #b9a6cc;box-sizing:border-box;margin-top:4px"></div>`;
  const rows = steps.map((s, i) => `<tr>
    <td width="34" valign="top" align="center">${dot(s.accent)}${i < steps.length - 1 ? `<div style="width:2px;height:58px;background:#e5ddee;margin:4px auto 0"></div>` : ""}</td>
    <td valign="top" style="padding-bottom:${i < steps.length - 1 ? 16 : 0}px">
      <p style="margin:0;font-size:12px;font-weight:bold;letter-spacing:1px;color:${s.accent === "live" ? "#e0405f" : s.accent === "next" ? "#2f9e6b" : "#8b7aa0"}">${esc(s.when.toUpperCase())}</p>
      <p style="margin:2px 0 0;font-size:16px;color:${PLUM}"><strong>${esc(s.title)}</strong></p>
      <p style="margin:2px 0 0;font-size:14px;line-height:1.5;color:${MUTED}">${esc(s.body)}${s.href ? ` <a href="${esc(link(s.href))}" style="color:#6b2fa3;font-weight:bold;text-decoration:none">${esc(s.linkText ?? "Open")} →</a>` : ""}</p>
    </td></tr>`).join("");
  return `<tr><td style="padding:14px 44px 4px"><table width="100%" cellpadding="0" cellspacing="0" style="font-family:${SANS}">${rows}</table></td></tr>`;
}

// The one action of the email.
export function button(text: string, href: string, note?: string): string {
  return `<tr><td align="center" style="padding:30px 44px 6px">
    <a href="${esc(link(href))}" style="display:block;background:#4b1d7a;color:#ffffff;font-family:${SANS};font-weight:bold;font-size:17px;text-decoration:none;padding:17px 0;border-radius:12px">${esc(text)}</a>
    ${note ? `<p style="margin:12px 0 0;font-family:${SANS};font-size:13px;color:#8b8295">${esc(note)}</p>` : ""}</td></tr>`;
}

// A dark event card for a live room.
export function eventCard(o: { title: string; when: string; host: string; note?: string; href?: string; linkText?: string }): string {
  return `<tr><td style="padding:6px 44px 4px"><table width="100%" cellpadding="0" cellspacing="0" style="background:${PLUM};border-radius:14px"><tr><td style="padding:20px 22px;font-family:${SANS};color:#ffffff">
    <p style="margin:0;font-size:12px;color:#ff8fa3;font-weight:bold;letter-spacing:1px">● LIVE VOICE ROOM</p>
    <p style="margin:6px 0 4px;font-family:${SERIF};font-size:22px">${esc(o.title)}</p>
    <p style="margin:0;font-size:14px;line-height:1.55;color:#d9cce6">${esc(o.when)} · with ${esc(o.host)}${o.note ? `<br>${esc(o.note)}` : ""}</p>
    ${o.href ? `<a href="${esc(link(o.href))}" style="display:inline-block;margin-top:14px;background:#3fd17c;color:#1d0b2e;font-weight:bold;font-size:14px;text-decoration:none;padding:10px 18px;border-radius:8px">${esc(o.linkText ?? "Join")}</a>` : ""}
  </td></tr></table></td></tr>`;
}

// "148 people are on this journey with you."
export function proof(main: string, sub?: string): string {
  const dots = ["#c0487a", "#3d6fd1", "#2f9e6b", "#c77b2a"].map((c, i) => `<span style="display:inline-block;width:28px;height:28px;border-radius:50%;background:${c};border:2px solid #f6f2fa;${i ? "margin-left:-8px;" : ""}"></span>`).join("");
  return `<tr><td style="padding:24px 44px 0"><table width="100%" cellpadding="0" cellspacing="0" style="background:#f6f2fa;border-radius:14px"><tr><td style="padding:16px 18px;font-family:${SANS}">
    <table cellpadding="0" cellspacing="0"><tr><td style="white-space:nowrap">${dots}</td>
    <td style="padding-left:12px;font-size:14px;line-height:1.45;color:#3b3245">${esc(main).replace(/^(\S+ \S+)/, "<strong>$1</strong>")}${sub ? `<br><span style="color:#8b8295">${esc(sub)}</span>` : ""}</td></tr></table>
  </td></tr></table></td></tr>`;
}

// Simple rows, e.g. tribes with member counts.
export function list(items: { title: string; sub?: string }[]): string {
  return `<tr><td style="padding:4px 44px"><table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #ece6f2;border-radius:12px;font-family:${SANS}">
    ${items.map((it, i) => `<tr><td style="padding:13px 16px;${i < items.length - 1 ? "border-bottom:1px solid #ece6f2;" : ""}font-size:15px;line-height:1.45;color:${PLUM}"><strong>${esc(it.title)}</strong>${it.sub ? `<br><span style="font-size:13px;color:#8b8295">${esc(it.sub)}</span>` : ""}</td></tr>`).join("")}
  </table></td></tr>`;
}

export function signature(o: { closing?: string; ps?: string } = {}): string {
  return `<tr><td style="padding:28px 44px 38px;font-family:${SANS};font-size:16px;line-height:1.7;color:${INK}">
    <p style="margin:0">${esc(o.closing ?? "See you inside,")}</p>
    <table cellpadding="0" cellspacing="0" style="margin-top:12px"><tr>
      <td><div style="width:46px;height:46px;border-radius:50%;background:#4b1d7a;color:#fff;font-family:${SERIF};font-size:17px;line-height:46px;text-align:center">OA</div></td>
      <td style="padding-left:12px"><p style="margin:0;font-family:${SERIF};font-size:19px;color:${PLUM}">Olajide Ajibowo</p><p style="margin:0;font-size:13px;color:#7a7085">Founder, School of Purpose</p></td>
    </tr></table>
    ${o.ps ? `<p style="margin:22px 0 0;font-size:14px;color:#5e5468"><strong>P.S.</strong> ${esc(o.ps)}</p>` : ""}
  </td></tr>`;
}

// Puts the pieces together. preheader is the grey preview line shown in the inbox.
export function page(preheader: string, rows: string[]): string {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#efeaf4">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}${"&nbsp;&zwnj;".repeat(40)}</div>
<table width="100%" cellpadding="0" cellspacing="0" style="background:#efeaf4;padding:28px 10px 36px"><tr><td align="center">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#ffffff;border-radius:22px;overflow:hidden">
${rows.join("\n")}
</table>
<p style="margin:22px 0 0;font-family:${SANS};font-size:12px;line-height:1.7;color:#8b8295;text-align:center">The School of Purpose Global Ltd · <a href="${site()}" style="color:#6b2fa3">schoolofpurposeglobal.com</a><br>
You're receiving this because you have a campus account. <a href="${site()}/settings" style="color:#6b2fa3">Choose which emails you get</a></p>
</td></tr></table></body></html>`;
}

// A plain, undesigned personal note (for "a quick question from me" emails).
export function plainNote(paragraphs: string[]): string {
  return `<!doctype html><html><body style="margin:0;padding:24px 16px;font-family:${SANS};font-size:16px;line-height:1.7;color:#222">
  <div style="max-width:560px">${paragraphs.map((p) => `<p style="margin:0 0 16px">${esc(p).replace(/\n/g, "<br>")}</p>`).join("")}
  <p style="margin:0">Olajide</p><p style="margin:24px 0 0;font-size:12px;color:#999"><a href="${site()}/settings" style="color:#999">Email preferences</a></p></div></body></html>`;
}

// Lagos time (WAT, UTC+1, no daylight saving).
export function lagosTime(iso: string): string {
  return new Date(Date.parse(iso) + 3600_000).toLocaleString("en-GB", { weekday: "long", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "UTC" }).replace(":00", "").replace(" am", "am").replace(" pm", "pm") + " Lagos time";
}

// A personal note from Olajide: one big question and tap-to-answer replies.
// Each answer opens the reader's email app with the subject already filled in.
export function questionNote(o: { greeting: string; lead: string[]; question: string; answers: string[]; replyTo: string; preheader: string; firstName: string }): string {
  const chips = o.answers.map((a) => `<tr><td style="padding:0 0 10px">
    <a href="mailto:${esc(o.replyTo)}?subject=${encodeURIComponent(`${o.firstName}: ${a}`)}" style="display:block;border:2px solid #d9cce6;border-radius:12px;padding:14px 16px;font-family:${SANS};font-size:15px;font-weight:bold;color:${PLUM};text-decoration:none">${esc(a)} <span style="float:right;color:#2f9e6b">→</span></a></td></tr>`).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#efeaf4">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(o.preheader)}${"&nbsp;&zwnj;".repeat(40)}</div>
<table width="100%" cellpadding="0" cellspacing="0" style="background:#efeaf4;padding:28px 10px 36px"><tr><td align="center">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#ffffff;border-radius:22px;overflow:hidden;border-top:6px solid #3fd17c">
<tr><td style="padding:34px 40px 0">
  <table cellpadding="0" cellspacing="0"><tr>
    <td><div style="width:52px;height:52px;border-radius:50%;background:#4b1d7a;color:#fff;font-family:${SERIF};font-size:19px;line-height:52px;text-align:center">OA</div></td>
    <td style="padding-left:14px;font-family:${SANS}"><p style="margin:0;font-family:${SERIF};font-size:19px;color:${PLUM}">Olajide Ajibowo</p><p style="margin:0;font-size:13px;color:#7a7085">A personal note</p></td>
  </tr></table>
</td></tr>
<tr><td style="padding:26px 40px 0;font-family:${SANS};font-size:16px;line-height:1.7;color:${INK}">
  <p style="margin:0 0 12px">${esc(o.greeting)}</p>
  ${o.lead.map((p) => `<p style="margin:0 0 12px">${esc(p)}</p>`).join("")}
</td></tr>
<tr><td style="padding:14px 40px 6px"><table width="100%" cellpadding="0" cellspacing="0" style="background:#f6f1fa;border-radius:16px"><tr><td style="padding:26px 24px">
  <p style="margin:0;font-family:${SERIF};font-size:30px;line-height:1.2;color:${PLUM}">${esc(o.question)}</p>
  <p style="margin:10px 0 18px;font-family:${SANS};font-size:14px;color:#6f6480">Tap the one that fits. It comes straight to me.</p>
  <table width="100%" cellpadding="0" cellspacing="0">${chips}</table>
</td></tr></table></td></tr>
<tr><td style="padding:18px 40px 36px;font-family:${SANS};font-size:15px;line-height:1.7;color:#5e5468">
  <p style="margin:0">Or just hit reply and tell me in your own words. Even one line helps.</p>
  <p style="margin:18px 0 0;font-family:${SERIF};font-size:20px;color:${PLUM}">Olajide</p>
</td></tr>
</table>
<p style="margin:22px 0 0;font-family:${SANS};font-size:12px;line-height:1.7;color:#8b8295;text-align:center">The School of Purpose Global Ltd · <a href="${site()}" style="color:#6b2fa3">schoolofpurposeglobal.com</a><br><a href="${site()}/settings" style="color:#6b2fa3">Choose which emails you get</a></p>
</td></tr></table></body></html>`;
}

// Tap-to-answer replies inside the main design. Each opens the reader's email app with the answer filled in.
export function answerChips(o: { answers: string[]; replyTo: string; firstName: string }): string {
  const chips = o.answers.map((a, i) => `<tr><td style="padding:0 0 10px">
    <a href="mailto:${esc(o.replyTo)}?subject=${encodeURIComponent(`${o.firstName}: ${a}`)}" style="display:block;background:${i === 0 ? "#4b1d7a" : "#f6f1fa"};border-radius:12px;padding:16px 18px;font-family:${SANS};font-size:15px;font-weight:bold;color:${i === 0 ? "#ffffff" : PLUM};text-decoration:none">${esc(a)}<span style="float:right;color:${i === 0 ? "#9ff0bf" : "#2f9e6b"}">→</span></a></td></tr>`).join("");
  return `<tr><td style="padding:4px 44px 4px"><table width="100%" cellpadding="0" cellspacing="0">${chips}</table>
    <p style="margin:6px 0 0;font-family:${SANS};font-size:13px;color:#8b8295;text-align:center">Tap one and press send. It comes straight to me.</p></td></tr>`;
}

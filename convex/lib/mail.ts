// Sends email through Resend (https://resend.com). Works in every Convex runtime because it only uses fetch.
// Needs the RESEND_API_KEY secret. The sender must be on a domain verified in Resend.

export type MailAttachment = { filename: string; content: string; content_type?: string };

export type Mail = {
  from: string;
  to: string | string[];
  subject: string;
  text?: string;
  html?: string;
  reply_to?: string;
  attachments?: MailAttachment[];
  // The html is already a complete designed email: don't wrap it in the standard frame.
  raw?: boolean;
};

export async function sendEmail(mail: Mail): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("RESEND_API_KEY is not set");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      from: mail.from,
      to: Array.isArray(mail.to) ? mail.to : [mail.to],
      subject: mail.subject,
      ...(mail.text ? { text: mail.text } : {}),
      ...(mail.html ? { html: mail.raw ? mail.html : brandShell(mail.html) } : {}),
      // Replies go to the school's inbox unless a sender sets its own.
      reply_to: mail.reply_to ?? defaultReplyTo(),
      ...(mail.attachments?.length ? { attachments: mail.attachments } : {}),
    }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Email failed (${res.status}): ${detail.slice(0, 300)}`);
  }
}

// The address the school sends from, e.g. "School of Purpose <hello@schoolofpurposeglobal.com>".
// Where replies to school emails land. EMAIL_REPLY_TO overrides it.
export const defaultReplyTo = () => process.env.EMAIL_REPLY_TO ?? "hello@schoolofpurposeglobal.com";

export const defaultSender = () => process.env.EMAIL_FROM ?? "School of Purpose <hello@schoolofpurposeglobal.com>";

const siteUrl = () => (process.env.SITE_URL ?? "https://schoolofpurposeglobal.com").replace(/\/$/, "");

// Every email goes out inside the same frame: the school logo and name on top, a short footer below.
export function brandShell(inner: string): string {
  const site = siteUrl();
  return `<div style="background:#f4effa;padding:24px 12px;font-family:Arial,sans-serif">
  <div style="max-width:560px;margin:auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e6dcf2">
    <div style="background:#4b1d7a;padding:18px 24px">
      <table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:collapse"><tr>
        <td style="padding-right:12px;vertical-align:middle"><img src="${site}/brand/logo-badge.png" width="52" height="52" alt="School of Purpose" style="display:block;border:0;border-radius:11px" /></td>
        <td style="vertical-align:middle;color:#ffffff;font-family:Georgia,serif;font-size:20px;font-weight:bold">School of Purpose</td>
      </tr></table>
    </div>
    <div style="padding:24px">${inner}</div>
    <div style="padding:14px 24px;background:#faf7fd;border-top:1px solid #eee6f6;font-size:12px;color:#6b5a80">
      The School of Purpose Global Ltd · <a href="${site}" style="color:#4b1d7a">${site.replace(/^https?:\/\//, "")}</a>
    </div>
  </div>
</div>`;
}

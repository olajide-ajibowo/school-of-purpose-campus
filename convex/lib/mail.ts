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
      ...(mail.html ? { html: mail.html } : {}),
      ...(mail.reply_to ? { reply_to: mail.reply_to } : {}),
      ...(mail.attachments?.length ? { attachments: mail.attachments } : {}),
    }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Email failed (${res.status}): ${detail.slice(0, 300)}`);
  }
}

// The address the school sends from, e.g. "School of Purpose <hello@schoolofpurposeglobal.com>".
export const defaultSender = () => process.env.EMAIL_FROM ?? "School of Purpose <hello@schoolofpurposeglobal.com>";

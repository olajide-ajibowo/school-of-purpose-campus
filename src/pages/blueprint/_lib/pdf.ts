import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import { BLUEPRINT_ITEMS } from "./items.ts";

export type ApprovedDoc = {
  items: Record<string, string>;
  approval: { code: string; studentName: string; lecturerName: string; approvedAt: string; version: number };
  signatureUrl: string | null;
  stampUrl: string | null;
};

const PURPLE: [number, number, number] = [74, 26, 107];
const MARGIN = 20;

async function toDataUrl(url: string): Promise<string> {
  const blob = await (await fetch(url)).blob();
  return await new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("Could not read image"));
    r.readAsDataURL(blob);
  });
}

function footer(pdf: jsPDF, code: string) {
  const pages = pdf.getNumberOfPages();
  const w = pdf.internal.pageSize.getWidth();
  const h = pdf.internal.pageSize.getHeight();
  for (let i = 1; i <= pages; i++) {
    pdf.setPage(i);
    pdf.setDrawColor(...PURPLE);
    pdf.line(MARGIN, h - 16, w - MARGIN, h - 16);
    pdf.setFont("helvetica", "normal").setFontSize(8).setTextColor(110);
    pdf.text(`The School of Purpose Global Ltd  |  ${code}`, MARGIN, h - 10);
    pdf.text(`Page ${i} of ${pages}`, w - MARGIN, h - 10, { align: "right" });
  }
}

async function header(line1: string, line2: string) {
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  // The logo without its white circle, at its own proportions (149 x 168).
  const logo = await toDataUrl("/brand/logo-mark.png").catch(() => null);
  if (logo) pdf.addImage(logo, "PNG", MARGIN, 10, 17, 19.2);
  pdf.setFont("times", "bold").setFontSize(18).setTextColor(...PURPLE);
  pdf.text("The School of Purpose", MARGIN + 22, 20);
  pdf.setFont("helvetica", "normal").setFontSize(9).setTextColor(110);
  pdf.text("VIRTUAL CAMPUS", MARGIN + 22, 26);
  let y = 44;
  pdf.setFont("times", "bold").setFontSize(24).setTextColor(...PURPLE);
  pdf.text("My Prophetic Blueprint", MARGIN, y);
  y += 9;
  pdf.setFont("helvetica", "normal").setFontSize(11).setTextColor(40);
  pdf.text(line1, MARGIN, y);
  y += 6;
  pdf.text(line2, MARGIN, y);
  return { pdf, y: y + 12 };
}

// Writes the 13 items; `status` adds a "Drafted"/"Finalised" tag after each heading.
function renderItems(pdf: jsPDF, items: Record<string, string>, top: number, status?: Record<string, string>): number {
  const w = pdf.internal.pageSize.getWidth();
  const h = pdf.internal.pageSize.getHeight();
  const textW = w - MARGIN * 2;
  let y = top;
  BLUEPRINT_ITEMS.forEach((item, i) => {
    const body = pdf.splitTextToSize(items[item.key]?.trim() || "Not provided.", textW) as string[];
    // Keep a heading together with the start of its text.
    if (y + Math.min(18 + body.length * 5.2, 30) > h - 24) {
      pdf.addPage();
      y = 24;
    }
    pdf.setFont("times", "bold").setFontSize(14).setTextColor(...PURPLE);
    pdf.text(`${i + 1}. ${item.title}`, MARGIN, y);
    if (status?.[item.key]) {
      pdf.setFont("helvetica", "bold").setFontSize(8).setTextColor(110);
      pdf.text(status[item.key]!.toUpperCase(), w - MARGIN, y, { align: "right" });
    }
    y += 5.5;
    pdf.setFont("helvetica", "italic").setFontSize(9).setTextColor(120);
    pdf.text(pdf.splitTextToSize(item.definition, textW) as string[], MARGIN, y);
    y += 6;
    pdf.setFont("helvetica", "normal").setFontSize(11).setTextColor(30);
    for (const line of body) {
      if (y > h - 24) {
        pdf.addPage();
        y = 24;
      }
      pdf.text(line, MARGIN, y);
      y += 5.2;
    }
    y += 6;
  });
  return y;
}

// "Download my blueprint (PDF)": the student's current working copy, any time.
export async function buildDraftBlueprintPdf(items: Record<string, string>, status: Record<string, string>, name: string): Promise<jsPDF> {
  const { pdf, y } = await header(`Student: ${name || "Student"}`, `Working copy, ${new Date().toLocaleDateString()}`);
  renderItems(pdf, items, y, status);
  footer(pdf, "Working copy - not an approved document");
  return pdf;
}

export async function buildBlueprintPdf(doc: ApprovedDoc, siteOrigin: string): Promise<jsPDF> {
  const { pdf, y: top } = await header(`Student: ${doc.approval.studentName}`, `Approved: ${new Date(doc.approval.approvedAt).toLocaleDateString()}  (version ${doc.approval.version})`);
  const w = pdf.internal.pageSize.getWidth();
  const h = pdf.internal.pageSize.getHeight();
  let y = renderItems(pdf, doc.items, top);

  // Approval block: signature, stamp and QR sit together so nothing is clipped.
  if (y > h - 70) {
    pdf.addPage();
    y = 24;
  }
  pdf.setDrawColor(...PURPLE).line(MARGIN, y, w - MARGIN, y);
  y += 8;
  pdf.setFont("helvetica", "bold").setFontSize(10).setTextColor(40);
  pdf.text("Approved by", MARGIN, y);
  pdf.setFont("helvetica", "normal");
  pdf.text(doc.approval.lecturerName, MARGIN, y + 5);
  if (doc.signatureUrl) {
    const sig = await toDataUrl(doc.signatureUrl).catch(() => null);
    if (sig) pdf.addImage(sig, "PNG", MARGIN, y + 8, 40, 16);
  }
  if (doc.stampUrl) {
    const stamp = await toDataUrl(doc.stampUrl).catch(() => null);
    if (stamp) pdf.addImage(stamp, "PNG", MARGIN + 55, y + 2, 28, 28);
  }
  const verifyUrl = `${siteOrigin}/verify/${doc.approval.code}`;
  const qr = await QRCode.toDataURL(verifyUrl, { margin: 1, width: 240 });
  pdf.addImage(qr, "PNG", w - MARGIN - 28, y, 28, 28);
  pdf.setFontSize(8).setTextColor(110);
  pdf.text(doc.approval.code, w - MARGIN - 14, y + 32, { align: "center" });

  footer(pdf, `Ref ${doc.approval.code}`);
  return pdf;
}

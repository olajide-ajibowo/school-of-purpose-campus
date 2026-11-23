import { jsPDF } from "jspdf";
import { formatMoney, type Currency } from "./pricing.ts";

export type ReceiptData = {
  reference: string;
  amount: number;
  currency: Currency;
  paidAt: string;
  studentName: string;
  email: string | null;
  programmeTitle: string;
  cohortName: string | null;
  instalmentNumber: number | null;
  partsTotal: number | null;
  planTotal: number | null;
  couponCode: string | null;
  channel: string | null;
  last4: string | null;
  schoolEmail: string;
  schoolAddress: string;
  rcNumber: string;
  logo: string | null;
};

const PURPLE: [number, number, number] = [74, 26, 107];
const GREEN: [number, number, number] = [60, 170, 110];
const MARGIN = 22;

// jsPDF's built-in fonts have no naira sign, so the PDF writes "NGN".
const pdfMoney = (amount: number, currency: Currency) => formatMoney(amount, currency).replace("₦", "NGN ");

const longDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" }) + " (WAT)";

export function receiptRows(d: ReceiptData): [string, string][] {
  const rows: [string, string][] = [
    ["Received from", d.studentName],
    ...(d.email ? [["Email", d.email] as [string, string]] : []),
    ["For", d.cohortName ? `${d.programmeTitle} (${d.cohortName})` : d.programmeTitle],
  ];
  if (d.partsTotal && d.partsTotal > 1) {
    rows.push(["Payment", `Part ${d.instalmentNumber ?? 1} of ${d.partsTotal}`]);
    if (d.planTotal) rows.push(["Total programme fee", pdfMoney(d.planTotal, d.currency)]);
  }
  if (d.couponCode) rows.push(["Coupon", d.couponCode]);
  if (d.channel) rows.push(["Paid by", `${d.channel[0]?.toUpperCase() ?? ""}${d.channel.slice(1)}${d.last4 ? ` ending ${d.last4}` : ""}`]);
  rows.push(["Date", longDateTime(d.paidAt)], ["Reference", d.reference]);
  return rows;
}

const imageFormat = (dataUrl: string) => (dataUrl.startsWith("data:image/jpeg") ? "JPEG" : "PNG");

// A one-page A4 payment receipt.
export function buildReceipt(d: ReceiptData): ArrayBuffer {
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const w = pdf.internal.pageSize.getWidth();
  const h = pdf.internal.pageSize.getHeight();

  pdf.setFillColor(...PURPLE).rect(0, 0, w, 6, "F");
  pdf.setFillColor(...GREEN).rect(0, 6, w, 1.5, "F");
  if (d.logo) pdf.addImage(d.logo, imageFormat(d.logo), MARGIN, 12, 19.5, 22);
  pdf.setFont("times", "bold").setFontSize(18).setTextColor(...PURPLE);
  pdf.text("The School of Purpose Global Ltd", MARGIN + 25, 22);
  pdf.setFont("helvetica", "normal").setFontSize(9).setTextColor(110);
  const contact = [d.rcNumber ? `RC ${d.rcNumber}` : null, d.schoolEmail, "schoolofpurposeglobal.com"].filter(Boolean).join("  |  ");
  pdf.text(contact, MARGIN + 25, 28);
  if (d.schoolAddress) pdf.text(d.schoolAddress, MARGIN + 25, 33, { maxWidth: w - MARGIN * 2 - 25 });
  pdf.setDrawColor(...PURPLE).setLineWidth(0.4).line(MARGIN, 40, w - MARGIN, 40);

  pdf.setFont("times", "bold").setFontSize(22).setTextColor(...PURPLE);
  pdf.text("PAYMENT RECEIPT", MARGIN, 56);

  // The amount, large, in a soft box.
  pdf.setFillColor(240, 250, 244).setDrawColor(...GREEN).setLineWidth(0.4).roundedRect(MARGIN, 64, w - MARGIN * 2, 26, 3, 3, "FD");
  pdf.setFont("helvetica", "normal").setFontSize(10).setTextColor(70);
  pdf.text("Amount paid", MARGIN + 6, 73);
  pdf.setFont("helvetica", "bold").setFontSize(22).setTextColor(30);
  pdf.text(pdfMoney(d.amount, d.currency), MARGIN + 6, 84);
  pdf.setFont("helvetica", "bold").setFontSize(10).setTextColor(...GREEN);
  pdf.text("PAID", w - MARGIN - 6, 73, { align: "right" });

  let y = 104;
  for (const [label, value] of receiptRows(d)) {
    pdf.setFont("helvetica", "normal").setFontSize(10).setTextColor(110);
    pdf.text(label, MARGIN, y);
    pdf.setFont("helvetica", "bold").setTextColor(30);
    const lines = pdf.splitTextToSize(value, w - MARGIN * 2 - 55) as string[];
    pdf.text(lines, MARGIN + 55, y);
    y += Math.max(1, lines.length) * 5 + 4;
    pdf.setDrawColor(230).setLineWidth(0.2).line(MARGIN, y - 4, w - MARGIN, y - 4);
  }

  y += 6;
  pdf.setFont("helvetica", "normal").setFontSize(10).setTextColor(70);
  pdf.text(
    pdf.splitTextToSize("Thank you. This receipt confirms your payment to The School of Purpose Global Ltd. Please keep it for your records and quote the reference if you contact the school.", w - MARGIN * 2) as string[],
    MARGIN,
    y,
    { lineHeightFactor: 1.5 },
  );

  pdf.setDrawColor(...PURPLE).setLineWidth(0.4).line(MARGIN, h - 22, w - MARGIN, h - 22);
  pdf.setFontSize(8).setTextColor(110);
  pdf.text("Payments are processed securely by Paystack.", MARGIN, h - 16);
  pdf.text("The School of Purpose Global Ltd", w - MARGIN, h - 16, { align: "right" });
  pdf.setFillColor(...PURPLE).rect(0, h - 6, w, 6, "F");
  return pdf.output("arraybuffer");
}

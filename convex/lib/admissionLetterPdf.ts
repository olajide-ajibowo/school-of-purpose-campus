import { jsPDF } from "jspdf";

export type LetterData = {
  // Letters made before provisional/final existed have no kind and are provisional.
  kind?: "provisional" | "final";
  code: string;
  fullName: string;
  programmeTitle: string;
  cohortName: string;
  startDate: string;
  endDate: string;
  issuedAt: string;
  signerName: string;
  // Images as data URLs (PNG or JPEG), already fetched by the caller.
  logo: string | null;
  // The school email printed in the letterhead.
  schoolEmail?: string;
  signature: string | null;
  stamp: string | null;
  verifyUrl: string;
};

const PURPLE: [number, number, number] = [74, 26, 107];
const GREEN: [number, number, number] = [60, 170, 110];
const MARGIN = 22;

const longDate = (d: string) =>
  new Date(d.length === 10 ? `${d}T12:00:00Z` : d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

const imageFormat = (dataUrl: string) => (dataUrl.startsWith("data:image/jpeg") || dataUrl.startsWith("data:image/jpg") ? "JPEG" : "PNG");

// A one-page A4 admission letter with the school's signature and stamp.
export function buildAdmissionLetter(d: LetterData): ArrayBuffer {
  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const w = pdf.internal.pageSize.getWidth();
  const h = pdf.internal.pageSize.getHeight();
  const textW = w - MARGIN * 2;

  // Letterhead
  pdf.setFillColor(...PURPLE).rect(0, 0, w, 6, "F");
  pdf.setFillColor(...GREEN).rect(0, 6, w, 1.5, "F");
  if (d.logo) pdf.addImage(d.logo, imageFormat(d.logo), MARGIN, 12, 19.5, 22, "logo", "SLOW");
  pdf.setFont("times", "bold").setFontSize(20).setTextColor(...PURPLE);
  pdf.text("The School of Purpose", MARGIN + 25, 23);
  pdf.setFont("helvetica", "normal").setFontSize(9).setTextColor(110);
  pdf.text(`VIRTUAL CAMPUS  |  schoolofpurposeglobal.com  |  ${d.schoolEmail ?? "hello@schoolofpurposeglobal.com"}`, MARGIN + 25, 29);
  pdf.setDrawColor(...PURPLE).setLineWidth(0.4).line(MARGIN, 40, w - MARGIN, 40);

  let y = 52;
  pdf.setFont("helvetica", "normal").setFontSize(10).setTextColor(60);
  pdf.text(`Date: ${longDate(d.issuedAt)}`, MARGIN, y);
  pdf.text(`Ref: ${d.code}`, w - MARGIN, y, { align: "right" });
  y += 12;
  pdf.setTextColor(30).setFontSize(11);
  pdf.text(`Dear ${d.fullName},`, MARGIN, y);
  y += 12;

  pdf.setFont("times", "bold").setFontSize(17).setTextColor(...PURPLE);
  const final = d.kind === "final";
  pdf.text(final ? "LETTER OF FINAL ADMISSION" : "LETTER OF PROVISIONAL ADMISSION", w / 2, y, { align: "center" });
  y += 7;
  if (!final) {
    pdf.setFont("helvetica", "bold").setFontSize(10).setTextColor(...GREEN);
    pdf.text("SUBJECT TO INTERVIEW APPROVAL", w / 2, y, { align: "center" });
    y += 7;
    // A boxed notice so the provisional condition cannot be missed.
    const notice = pdf.splitTextToSize(
      "This is a provisional admission letter. It is not a final offer of admission. Your place is subject to the approval of your admission interview. Your final admission letter will be issued only after the interview is successfully completed.",
      textW - 10,
    ) as string[];
    const boxH = notice.length * 5.2 + 7;
    pdf.setDrawColor(...PURPLE).setFillColor(246, 240, 250).setLineWidth(0.4).rect(MARGIN, y, textW, boxH, "FD");
    pdf.setFont("helvetica", "bold").setFontSize(10).setTextColor(...PURPLE);
    pdf.text(notice, MARGIN + 5, y + 6, { lineHeightFactor: 1.45 });
    y += boxH + 8;
  } else {
    y += 5;
  }

  const paragraphs = final
    ? [
        `Following the successful approval of your admission interview, we are delighted to confirm your full and final admission into the ${d.programmeTitle} at The School of Purpose, as a member of the ${d.cohortName}. This letter replaces your provisional admission letter.`,
        `Your programme runs from ${longDate(d.startDate)} to ${longDate(d.endDate)}. Lectures, live classes, assignments and the student community are all available on the Virtual Campus, where you can sign in with the same account you used to apply.`,
        "As agreed on your admission form, you will follow the lecture rules, attend all lectures and complete all class work and assignments. The first three months are a screening period, at the end of which your place will be reviewed.",
        "We believe this is the beginning of a life-changing journey of discovering and living out your God-given purpose. On behalf of the school, welcome. We look forward to walking this journey with you.",
      ]
    : [
        `We are pleased to inform you that you have been offered provisional admission into the ${d.programmeTitle} at The School of Purpose, as a member of the ${d.cohortName}.`,
        "This admission is provisional and subject to interview approval. Please book your interview time on the Admissions page of the Virtual Campus. Once your interview has been approved, the school will issue your final admission letter.",
        `The programme runs from ${longDate(d.startDate)} to ${longDate(d.endDate)}. While your admission is provisional you may sign in to the Virtual Campus with the same account you used to apply and begin your lessons.`,
        "As agreed on your admission form, you will follow the lecture rules, attend all lectures and complete all class work and assignments. We look forward to meeting you at your interview.",
      ];
  pdf.setFont("helvetica", "normal").setFontSize(11).setTextColor(35);
  for (const p of paragraphs) {
    const lines = pdf.splitTextToSize(p, textW) as string[];
    pdf.text(lines, MARGIN, y, { lineHeightFactor: 1.5 });
    y += lines.length * 6 + 5;
  }

  y += 4;
  pdf.text("Yours faithfully,", MARGIN, y);
  const signTop = y + 3;
  if (d.signature) pdf.addImage(d.signature, imageFormat(d.signature), MARGIN, signTop, 48, 20, "signature", "SLOW");
  if (d.stamp) pdf.addImage(d.stamp, imageFormat(d.stamp), MARGIN + 62, signTop - 6, 36, 36, "stamp", "SLOW");
  y = signTop + 24;
  pdf.setDrawColor(150).setLineWidth(0.2).line(MARGIN, y, MARGIN + 60, y);
  pdf.setFont("helvetica", "bold").setFontSize(11).setTextColor(30);
  pdf.text(d.signerName, MARGIN, y + 6);
  pdf.setFont("helvetica", "normal").setFontSize(10).setTextColor(90);
  pdf.text("For: The School of Purpose", MARGIN, y + 11);

  // Footer with the public check link
  pdf.setDrawColor(...PURPLE).setLineWidth(0.4).line(MARGIN, h - 22, w - MARGIN, h - 22);
  pdf.setFontSize(8).setTextColor(110);
  pdf.text(`Confirm this letter is genuine at ${d.verifyUrl}`, MARGIN, h - 16);
  pdf.text("The School of Purpose Global Ltd", w - MARGIN, h - 16, { align: "right" });
  pdf.setFillColor(...PURPLE).rect(0, h - 6, w, 6, "F");

  return pdf.output("arraybuffer");
}

import PDFDocument from "pdfkit";
import path from "path";
import fs from "fs";

interface CertPayload {
  recipientName: string;
  courseTitle:   string;
  quizScore:     number;
  issueDate:     Date;
}

export async function generateCertificatePDF(payload: CertPayload): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", layout: "landscape", margin: 60 });
    const chunks: Buffer[] = [];

    doc.on("data",  (c: Buffer) => chunks.push(c));
    doc.on("end",   ()   => resolve(Buffer.concat(chunks)));
    doc.on("error", (e: Error)  => reject(e));

    const W = 841.89; // A4 landscape width pt
    const H = 595.28; // A4 landscape height pt
    const primary = "#1a3a5c";
    const secondary = "#f07d3a";

    // ── Background ────────────────────────────────────────────
    doc.rect(0, 0, W, H).fill("#f8fafc");

    // Decorative border
    doc.rect(20, 20, W - 40, H - 40)
       .lineWidth(3).strokeColor(primary).stroke();
    doc.rect(28, 28, W - 56, H - 56)
       .lineWidth(1).strokeColor(secondary).stroke();

    // Corner accents
    const corners = [[20,20],[W-80,20],[20,H-80],[W-80,H-80]];
    corners.forEach(([x, y]) => {
      doc.rect(x, y, 60, 60).fill(secondary).opacity(0.15);
    });
    doc.opacity(1);

    // ── Logo / org name ───────────────────────────────────────
    // Try to use logo if it exists in public folder
    const logoPath = path.join(process.cwd(), "public", "logo.jpg");
    if (fs.existsSync(logoPath)) {
      doc.image(logoPath, W / 2 - 60, 48, { width: 120, align: "center" });
      doc.moveDown(5);
    } else {
      doc.fontSize(14).fillColor(primary).font("Helvetica-Bold")
         .text("AI LITERACY AFRICA", 0, 60, { align: "center" });
    }

    // ── Certificate heading ───────────────────────────────────
    doc.fontSize(10).fillColor(secondary).font("Helvetica")
       .text("C E R T I F I C A T E   O F   C O M P L E T I O N", 0, 130, { align: "center", characterSpacing: 2 });

    // Divider
    doc.moveTo(160, 155).lineTo(W - 160, 155).lineWidth(1).strokeColor(secondary).stroke();

    // ── Main text ─────────────────────────────────────────────
    doc.fontSize(14).fillColor("#374151").font("Helvetica")
       .text("This is to certify that", 0, 175, { align: "center" });

    doc.fontSize(36).fillColor(primary).font("Helvetica-Bold")
       .text(payload.recipientName, 0, 205, { align: "center" });

    // Underline name
    const nameWidth = doc.widthOfString(payload.recipientName);
    const nameX = (W - nameWidth) / 2;
    doc.moveTo(nameX, 248).lineTo(nameX + nameWidth, 248)
       .lineWidth(1.5).strokeColor(secondary).stroke();

    doc.fontSize(14).fillColor("#374151").font("Helvetica")
       .text("has successfully completed the course", 0, 265, { align: "center" });

    doc.fontSize(22).fillColor(primary).font("Helvetica-Bold")
       .text(payload.courseTitle, 0, 293, { align: "center" });

    doc.fontSize(13).fillColor("#6b7280").font("Helvetica")
       .text(`with a quiz score of ${payload.quizScore}%`, 0, 330, { align: "center" });

    // ── Issue date ────────────────────────────────────────────
    const dateStr = payload.issueDate.toLocaleDateString("en-GB", {
      day: "numeric", month: "long", year: "numeric"
    });
    doc.fontSize(11).fillColor("#9ca3af").font("Helvetica")
       .text(`Issued on ${dateStr}`, 0, H - 110, { align: "center" });

    // ── Signature line ────────────────────────────────────────
    const sigX = W / 2 - 80;
    doc.moveTo(sigX, H - 80).lineTo(sigX + 160, H - 80)
       .lineWidth(1).strokeColor("#d1d5db").stroke();
    doc.fontSize(10).fillColor("#6b7280").font("Helvetica")
       .text("Authorised Signature", sigX - 20, H - 70, { width: 200, align: "center" });

    doc.end();
  });
}

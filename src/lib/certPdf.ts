// import PDFDocument from "pdfkit";
// import path from "path";
// import fs from "fs";

// interface CertPayload {
//   recipientName: string;
//   courseTitle:   string;
//   quizScore:     number;
//   issueDate:     Date;
// }

// export async function generateCertificatePDF(payload: CertPayload): Promise<Buffer> {
//   return new Promise((resolve, reject) => {
//     const doc = new PDFDocument({ size: "A4", layout: "landscape", margin: 60 });
//     const chunks: Buffer[] = [];

//     doc.on("data",  (c: Buffer) => chunks.push(c));
//     doc.on("end",   ()   => resolve(Buffer.concat(chunks)));
//     doc.on("error", (e: Error)  => reject(e));

//     const W = 841.89; // A4 landscape width pt
//     const H = 595.28; // A4 landscape height pt
//     const primary = "#1a3a5c";
//     const secondary = "#f07d3a";

//     // ── Background ────────────────────────────────────────────
//     doc.rect(0, 0, W, H).fill("#f8fafc");

//     // Decorative border
//     doc.rect(20, 20, W - 40, H - 40)
//        .lineWidth(3).strokeColor(primary).stroke();
//     doc.rect(28, 28, W - 56, H - 56)
//        .lineWidth(1).strokeColor(secondary).stroke();

//     // Corner accents
//     const corners = [[20,20],[W-80,20],[20,H-80],[W-80,H-80]];
//     corners.forEach(([x, y]) => {
//       doc.rect(x, y, 60, 60).fill(secondary).opacity(0.15);
//     });
//     doc.opacity(1);

//     // ── Logo / org name ───────────────────────────────────────
//     // Try to use logo if it exists in public folder
//     const logoPath = path.join(process.cwd(), "public", "logo.jpg");
//     if (fs.existsSync(logoPath)) {
//       doc.image(logoPath, W / 2 - 60, 48, { width: 120, align: "center" });
//       doc.moveDown(5);
//     } else {
//       doc.fontSize(14).fillColor(primary).font("Helvetica-Bold")
//          .text("AI LITERACY AFRICA", 0, 60, { align: "center" });
//     }

//     // ── Certificate heading ───────────────────────────────────
//     doc.fontSize(10).fillColor(secondary).font("Helvetica")
//        .text("C E R T I F I C A T E   O F   C O M P L E T I O N", 0, 130, { align: "center", characterSpacing: 2 });

//     // Divider
//     doc.moveTo(160, 155).lineTo(W - 160, 155).lineWidth(1).strokeColor(secondary).stroke();

//     // ── Main text ─────────────────────────────────────────────
//     doc.fontSize(14).fillColor("#374151").font("Helvetica")
//        .text("This is to certify that", 0, 175, { align: "center" });

//     doc.fontSize(36).fillColor(primary).font("Helvetica-Bold")
//        .text(payload.recipientName, 0, 205, { align: "center" });

//     // Underline name
//     const nameWidth = doc.widthOfString(payload.recipientName);
//     const nameX = (W - nameWidth) / 2;
//     doc.moveTo(nameX, 248).lineTo(nameX + nameWidth, 248)
//        .lineWidth(1.5).strokeColor(secondary).stroke();

//     doc.fontSize(14).fillColor("#374151").font("Helvetica")
//        .text("has successfully completed the course", 0, 265, { align: "center" });

//     doc.fontSize(22).fillColor(primary).font("Helvetica-Bold")
//        .text(payload.courseTitle, 0, 293, { align: "center" });

//     doc.fontSize(13).fillColor("#6b7280").font("Helvetica")
//        .text(`with a quiz score of ${payload.quizScore}%`, 0, 330, { align: "center" });

//     // ── Issue date ────────────────────────────────────────────
//     const dateStr = payload.issueDate.toLocaleDateString("en-GB", {
//       day: "numeric", month: "long", year: "numeric"
//     });
//     doc.fontSize(11).fillColor("#9ca3af").font("Helvetica")
//        .text(`Issued on ${dateStr}`, 0, H - 110, { align: "center" });

//     // ── Signature line ────────────────────────────────────────
//     const sigX = W / 2 - 80;
//     doc.moveTo(sigX, H - 80).lineTo(sigX + 160, H - 80)
//        .lineWidth(1).strokeColor("#d1d5db").stroke();
//     doc.fontSize(10).fillColor("#6b7280").font("Helvetica")
//        .text("Authorised Signature", sigX - 20, H - 70, { width: 200, align: "center" });

//     doc.end();
//   });
// }


import PDFDocument from "pdfkit";
import path from "path";
import fs from "fs";

interface CertPayload {
  recipientName: string;
  courseTitle:   string;
  courseId:      string;   // used to pick the right template
  quizScore:     number;
  issueDate:     Date;
  certNumber:    string;
}

// ── Per-course text placement config ─────────────────────────
// Adjust x, y, size, color per certificate design.
// x/y are in PDF points from top-left (72pt = 1 inch).
// Run the app once and tweak these until text lands correctly.
interface TextConfig {
  name:       { x: number; y: number; size: number; color: string; font: string };
  date:       { x: number; y: number; size: number; color: string; font: string };
  certNumber: { x: number; y: number; size: number; color: string; font: string };
}

const DEFAULT_CONFIG: TextConfig = {
  name:       { x: 0,   y: 290, size: 36, color: "#1a3a5c", font: "Helvetica-Bold" },
  date:       { x: 150,   y: 475, size: 14, color: "#6b7280", font: "Helvetica"      },
  certNumber: { x: 180,   y: 95, size: 11, color: "#6b7280", font: "Helvetica"      },
};

// Add course-specific overrides here if text lands in different spots per template
const COURSE_CONFIGS: Record<string, Partial<TextConfig>> = {
  // "<courseId>": { name: { x: 100, y: 350, size: 40, color: "#000", font: "Helvetica-Bold" } }
};

function getConfig(courseId: string): TextConfig {
  const override = COURSE_CONFIGS[courseId] || {};
  return {
    name:       { ...DEFAULT_CONFIG.name,       ...(override.name       || {}) },
    date:       { ...DEFAULT_CONFIG.date,       ...(override.date       || {}) },
    certNumber: { ...DEFAULT_CONFIG.certNumber, ...(override.certNumber || {}) },
  };
}

export async function generateCertificatePDF(payload: CertPayload): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    // Pick template: course-specific → default → fallback to plain PDF
    const templatesDir  = path.join(process.cwd(), "public", "cert-templates");
    const courseTemplate  = path.join(templatesDir, `${payload.courseId}.jpg`);
    const defaultTemplate = path.join(templatesDir, "default.jpg");
    const templatePath    = fs.existsSync(courseTemplate) ? courseTemplate
                          : fs.existsSync(defaultTemplate) ? defaultTemplate
                          : null;

    const doc    = new PDFDocument({ size: "A4", layout: "landscape", margin: 0 });
    const chunks: Buffer[] = [];
    doc.on("data",  (c: Buffer) => chunks.push(c));
    doc.on("end",   ()          => resolve(Buffer.concat(chunks)));
    doc.on("error", (e: Error)  => reject(e));

    const W = 841.89;
    const H = 595.28;

    // 1. Background — template image stretched to full page
    if (templatePath) {
      doc.image(templatePath, 0, 0, { width: W, height: H });
    } else {
      // Minimal fallback if no template image found
      doc.rect(0, 0, W, H).fill("#f8fafc");
      doc.fontSize(10).fillColor("#9ca3af").font("Helvetica")
         .text("AI Literacy Africa", 0, 40, { align: "center", width: W });
    }

    const cfg = getConfig(payload.courseId);

    // 2. Recipient name
    doc.fontSize(cfg.name.size)
       .fillColor(cfg.name.color)
       .font(cfg.name.font)
       .text(payload.recipientName, cfg.name.x || 0, cfg.name.y,
             { align: cfg.name.x ? "left" : "center", width: W });

    // 3. Date
    const dateStr = payload.issueDate.toLocaleDateString("en-GB", {
      day: "numeric", month: "long", year: "numeric"
    });
    doc.fontSize(cfg.date.size)
       .fillColor(cfg.date.color)
       .font(cfg.date.font)
       .text(dateStr, cfg.date.x || 0, cfg.date.y,
             { align: cfg.date.x ? "left" : "center", width: W });

    // 4. Certificate number
    doc.fontSize(cfg.certNumber.size)
       .fillColor(cfg.certNumber.color)
       .font(cfg.certNumber.font)
       .text(payload.certNumber, cfg.certNumber.x || 0, cfg.certNumber.y,
             { align: cfg.certNumber.x ? "left" : "center", width: W });

    doc.end();
  });
}
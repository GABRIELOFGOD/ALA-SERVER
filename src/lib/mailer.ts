import nodemailer from "nodemailer";
import { config } from "dotenv";
config();

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT) || 587,
  secure: true,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
});

interface CertEmailPayload {
  to: string; name: string; courseTitle: string;
  pdfBuffer?: Buffer;        // direct attachment
  certificateUrl?: string;   // fallback link if no buffer
}

interface QuizScorePayload {
  to: string; name: string; courseTitle: string; quizTitle: string;
  score: number; passed: boolean; passingScore: number;
}

export const sendCertificateEmail = async ({ to, name, courseTitle, pdfBuffer, certificateUrl }: CertEmailPayload) => {
  const downloadLine = certificateUrl
    ? `<a href="${certificateUrl}" style="display:inline-block;background:hsl(24,67%,51%);color:#fff;text-decoration:none;padding:12px 28px;border-radius:8px;font-weight:600;font-size:15px;">Download Certificate</a>`
    : "";

  const html = `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#f0f4f9;font-family:'Source Sans Pro',Arial,sans-serif;">
  <div style="max-width:560px;margin:40px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08);">
    <div style="background:hsl(240,47%,35%);padding:32px 40px;">
      <h1 style="margin:0;color:#fff;font-size:22px;font-weight:700;">AI Literacy Africa</h1>
      <p style="margin:4px 0 0;color:rgba(255,255,255,.7);font-size:13px;">Certificate of Completion</p>
    </div>
    <div style="padding:36px 40px;">
      <h2 style="margin:0 0 8px;color:hsl(240,47%,35%);font-size:20px;">Congratulations, ${name}! 🎉</h2>
      <p style="color:#4b5563;line-height:1.6;margin:0 0 24px;">Your certificate for <strong>${courseTitle}</strong> has been approved. ${pdfBuffer ? "It is attached to this email as a PDF." : "You can download it using the link below."}</p>
      ${downloadLine}
      <p style="color:#9ca3af;font-size:12px;margin:32px 0 0;">Questions? Contact support@ailiteracyafrica.com</p>
    </div>
  </div></body></html>`;

  const attachments = pdfBuffer
    ? [{ filename: `Certificate-${courseTitle.replace(/\s+/g,'-')}.pdf`, content: pdfBuffer, contentType: "application/pdf" }]
    : [];

  await transporter.sendMail({
    from:        `"AI Literacy Africa" <${process.env.SMTP_USER}>`,
    to,
    subject:     `🎓 Your Certificate for "${courseTitle}" is Ready!`,
    html,
    attachments
  });
};

export const sendQuizScoreEmail = async ({ to, name, courseTitle, quizTitle, score, passed, passingScore }: QuizScorePayload) => {
  const statusColor = passed ? "#16a34a" : "#dc2626";
  const statusText  = passed ? "PASSED ✓" : "NOT PASSED ✗";
  const html = `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#f0f4f9;font-family:'Source Sans Pro',Arial,sans-serif;">
  <div style="max-width:560px;margin:40px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08);">
    <div style="background:hsl(240,47%,35%);padding:32px 40px;">
      <h1 style="margin:0;color:#fff;font-size:22px;font-weight:700;">AI Literacy Africa</h1>
      <p style="margin:4px 0 0;color:rgba(255,255,255,.7);font-size:13px;">Quiz Score Report</p>
    </div>
    <div style="padding:36px 40px;">
      <h2 style="margin:0 0 8px;color:hsl(240,47%,35%);">Hi ${name},</h2>
      <p style="color:#4b5563;line-height:1.6;margin:0 0 20px;">Your quiz results for <strong>${courseTitle}</strong>:</p>
      <div style="background:#f8fafc;border-radius:12px;padding:20px;margin-bottom:24px;">
        <div style="font-size:13px;color:#6b7280;margin-bottom:4px;">${quizTitle}</div>
        <div style="font-size:42px;font-weight:800;color:${statusColor};">${score}%</div>
        <div style="font-size:14px;font-weight:700;color:${statusColor};">${statusText}</div>
        <div style="font-size:12px;color:#9ca3af;margin-top:4px;">Passing score: ${passingScore}%</div>
      </div>
      ${!passed ? `<p style="color:#4b5563;">Don't worry — you can retake the quiz anytime.</p>` : `<p style="color:#4b5563;">Well done! You can now request your certificate.</p>`}
      <p style="color:#9ca3af;font-size:12px;margin:32px 0 0;">Questions? Contact support@ailiteracyafrica.com</p>
    </div>
  </div></body></html>`;
  await transporter.sendMail({ from: `"AI Literacy Africa" <${process.env.SMTP_USER}>`, to, subject: `📊 Your Quiz Result for "${courseTitle}"`, html });
};

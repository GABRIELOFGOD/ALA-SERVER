/* eslint-disable @typescript-eslint/no-explicit-any */
import { Request, Response } from "express";
import path from "path";
import fs from "fs";
import { errorServer } from "../lib/utils";
import { CertificateRequest } from "../models/certificate.model";
import { Enrollment } from "../models/enrollment.model";
import { QuizAttempt } from "../models/quizAttempt.model";
import { Quiz } from "../models/quiz.model";
import { sendCertificateEmail } from "../lib/mailer";
import { generateCertificatePDF } from "../lib/certPdf";
import { uploadToCloudinary } from "../lib/cloudinary";

const uid = (req: Request) => (req.user!._id as any).toString() as string;

// ── User: Request certificate ────────────────────────────────
export const requestCertificate = async (req: Request, res: Response) => {
  try {
    const userId   = uid(req);
    const courseId = req.params.courseId;

    const enrollment = await Enrollment.findOne({ user: userId, course: courseId } as any);
    if (!enrollment)         return errorServer({ status: 403, res, message: "Not enrolled in this course" });
    if (!enrollment.isCompleted) return errorServer({ status: 400, res, message: "Complete all course modules first" });

    const courseQuiz = await Quiz.findOne({ course: courseId, module: null, type: "mcq", isPublished: true } as any);
    if (courseQuiz) {
      const best = await QuizAttempt.findOne({ user: userId, quiz: courseQuiz._id } as any).sort({ score: -1 }).lean();
      if (!best)        return errorServer({ status: 400, res, message: "You must complete the course quiz first" });
      if (!best.passed) return errorServer({ status: 400, res, message: `You need ${courseQuiz.passingScore}% to pass. Your best: ${best.score}%` });
    }

    const exists = await CertificateRequest.findOne({ user: userId, course: courseId } as any);
    if (exists) return errorServer({ status: 409, res, message: "Certificate already requested" });

    const quizScore = courseQuiz
      ? ((await QuizAttempt.findOne({ user: userId, quiz: courseQuiz._id } as any).sort({ score: -1 }).lean())?.score ?? 0)
      : 100;

    const certReq = await CertificateRequest.create({ user: userId, course: courseId, quizScore } as any);
    await selApproveCert(certReq._id.toString(), res);
    return res.status(201).json({ message: "Certificate sent to your email", data: certReq });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── User: Get my certificates ─────────────────────────────────
export const getMyCertificates = async (req: Request, res: Response) => {
  try {
    const certs = await CertificateRequest.find({ user: uid(req) } as any)
      .populate("course", "title description").lean();
    return res.json({ data: certs });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── Helper: get PDF buffer from cert record ───────────────────
async function getPdfBuffer(cert: any): Promise<Buffer | null> {
  if (cert.localPath && fs.existsSync(cert.localPath)) {
    return fs.readFileSync(cert.localPath);
  }
  // Fallback: regenerate
  try {
    const certNumber = `AILA-${new Date().getFullYear()}-${(cert._id as string).toString().slice(-6).toUpperCase()}`;

    return await generateCertificatePDF({
      recipientName: cert.user.name,
      courseTitle:   cert.course.title,
      courseId:      (cert.course._id as any).toString(),
      quizScore:     cert.quizScore,
      issueDate:     new Date(),
      certNumber
    });
  } catch (e) {
    console.error("PDF regeneration failed:", e);
    return null;
  }
}

// ── User: Download certificate PDF (direct binary, no redirect) ─
export const downloadCertificate = async (req: Request, res: Response) => {
  try {
    const userId = uid(req);
    const cert   = await CertificateRequest.findById(req.params.certId)
      .populate<{ user: { _id: any; name: string; email: string } }>("user", "name email")
      .populate<{ course: { title: string } }>("course", "title");
    if (!cert)                            return errorServer({ status: 404, res, message: "Certificate not found" });
    if (cert.user._id?.toString() !== userId) return errorServer({ status: 403, res, message: "Forbidden" });
    if (cert.status !== "approved")       return errorServer({ status: 400, res, message: "Certificate not yet approved" });

    const pdfBuffer = await getPdfBuffer(cert);
    if (!pdfBuffer)  return errorServer({ status: 500, res, message: "Could not generate PDF. Please contact support." });

    const filename = `AI-Literacy-Certificate-${cert.course.title.replace(/\s+/g, '-')}.pdf`;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Content-Length", pdfBuffer.length);
    // Allow CORS so the browser blob download works from frontend
    res.setHeader("Access-Control-Expose-Headers", "Content-Disposition");
    return res.send(pdfBuffer);
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── User: Email certificate (PDF attached directly) ───────────
export const emailCertificate = async (req: Request, res: Response) => {
  try {
    const userId = uid(req);
    const cert   = await CertificateRequest.findById(req.params.certId)
      .populate<{ user: { _id: any; name: string; email: string } }>("user", "name email")
      .populate<{ course: { title: string } }>("course", "title");
    if (!cert)                            return errorServer({ status: 404, res, message: "Not found" });
    if (cert.user._id?.toString() !== userId) return errorServer({ status: 403, res, message: "Forbidden" });
    if (cert.status !== "approved")       return errorServer({ status: 400, res, message: "Certificate not yet approved" });

    const pdfBuffer = await getPdfBuffer(cert);

    await sendCertificateEmail({
      to:          cert.user.email,
      name:        cert.user.name,
      courseTitle: cert.course.title,
      pdfBuffer:   pdfBuffer || undefined
    });
    return res.json({ message: "Certificate emailed with PDF attachment!" });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

export const generateCertificate = async (req: Request, res: Response) => {}

// ── Admin: All cert requests ──────────────────────────────────
export const getAllCertRequests = async (_req: Request, res: Response) => {
  try {
    const requests = await CertificateRequest.find()
      .populate("user", "name email").populate("course", "title")
      .sort({ requestedAt: -1 }).lean();
    return res.json({ data: requests });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── Admin: Approve / Reject ───────────────────────────────────
export const resolveCertRequest = async (req: Request, res: Response) => {
  try {
    const { requestId } = req.params;
    const { status }    = req.body as { status: "approved" | "rejected" };
    if (!["approved","rejected"].includes(status))
      return errorServer({ status: 400, res, message: "Status must be approved or rejected" });

    const certReq = await CertificateRequest.findById(requestId)
      .populate<{ user: { _id: any; name: string; email: string } }>("user", "name email")
      .populate<{ course: { _id: any; title: string } }>("course", "title");
    if (!certReq) return errorServer({ status: 404, res, message: "Request not found" });

    if (status === "approved") {
      // 1. Generate PDF
      const certNumber = `AILA-${new Date().getFullYear()}-${certReq._id.toString().slice(-6).toUpperCase()}`;

      const pdfBuffer = await generateCertificatePDF({
        recipientName: certReq.user.name,
        courseTitle:   certReq.course.title,
        courseId:      (certReq.course._id as any).toString(),
        quizScore:     certReq.quizScore,
        issueDate:     new Date(),
        certNumber
      });

      // 2. Save locally (primary)
      const certsDir  = path.join(process.cwd(), "uploads", "certificates");
      if (!fs.existsSync(certsDir)) fs.mkdirSync(certsDir, { recursive: true });
      const filename  = `cert-${certReq._id}.pdf`;
      const localPath = path.join(certsDir, filename);
      fs.writeFileSync(localPath, pdfBuffer);

      // 3. Upload to Cloudinary (secondary/backup)
      let cloudinaryUrl = "";
      try { cloudinaryUrl = await uploadToCloudinary(pdfBuffer, `certificates/${filename}`); }
      catch (e) { console.warn("Cloudinary upload failed:", e); }

      certReq.status        = "approved";
      certReq.certNumber = certNumber;
      certReq.resolvedAt    = new Date();
      certReq.localPath     = localPath;
      certReq.cloudinaryUrl = cloudinaryUrl;
      await certReq.save();

      // 4. Email with PDF attachment
      await sendCertificateEmail({
        to:          certReq.user.email,
        name:        certReq.user.name,
        courseTitle: certReq.course.title,
        pdfBuffer
      });
    } else {
      certReq.status     = "rejected";
      certReq.resolvedAt = new Date();
      await certReq.save();
    }

    return res.json({ message: `Certificate ${status}`, data: certReq });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── Self: Approve / Reject ───────────────────────────────────
export const selApproveCert = async (requestId: string, res: Response) => {
  try {
    // const { requestId } = req.params;
    const status = "approved";

    const certReq = await CertificateRequest.findById(requestId)
      .populate<{ user: { _id: any; name: string; email: string } }>("user", "name email")
      .populate<{ course: { _id: any; title: string } }>("course", "title");
    if (!certReq) return errorServer({ status: 404, res, message: "Request not found" });

    if (status === "approved") {
      // 1. Generate PDF
      const certNumber = `AILA-${new Date().getFullYear()}-${certReq._id.toString().slice(-6).toUpperCase()}`;

      const pdfBuffer = await generateCertificatePDF({
        recipientName: certReq.user.name,
        courseTitle:   certReq.course.title,
        courseId:      (certReq.course._id as any).toString(),
        quizScore:     certReq.quizScore,
        issueDate:     new Date(),
        certNumber
      });

      // 2. Save locally (primary)
      const certsDir  = path.join(process.cwd(), "uploads", "certificates");
      if (!fs.existsSync(certsDir)) fs.mkdirSync(certsDir, { recursive: true });
      const filename  = `cert-${certReq._id}.pdf`;
      const localPath = path.join(certsDir, filename);
      fs.writeFileSync(localPath, pdfBuffer);

      // 3. Upload to Cloudinary (secondary/backup)
      let cloudinaryUrl = "";
      try { cloudinaryUrl = await uploadToCloudinary(pdfBuffer, `certificates/${filename}`); }
      catch (e) { console.warn("Cloudinary upload failed:", e); }

      certReq.status        = "approved";
      certReq.certNumber = certNumber;
      certReq.resolvedAt    = new Date();
      certReq.localPath     = localPath;
      certReq.cloudinaryUrl = cloudinaryUrl;
      await certReq.save();

      // 4. Email with PDF attachment
      await sendCertificateEmail({
        to:          certReq.user.email,
        name:        certReq.user.name,
        courseTitle: certReq.course.title,
        pdfBuffer
      });
    } else {
      certReq.status     = "rejected";
      certReq.resolvedAt = new Date();
      await certReq.save();
    }

    return res.json({ message: `Certificate ${status}`, data: certReq });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

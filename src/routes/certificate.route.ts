import { Router } from "express";
import { requestCertificate, getMyCertificates, downloadCertificate, emailCertificate, getAllCertRequests, resolveCertRequest, generateCertificate } from "../controllers/certificate.controller";
import { getUserMiddleware, adminMiddleware } from "../middleware/user.middleware";

const router = Router();

// User
router.post("/:courseId/request", getUserMiddleware, requestCertificate);
router.get("/mine", getUserMiddleware, getMyCertificates);
router.get("/:certId/download", getUserMiddleware, downloadCertificate);
router.post("/:certId/email", getUserMiddleware, emailCertificate);

// Admin
router.get("/admin/all", adminMiddleware, getAllCertRequests);
router.patch("/admin/:requestId/resolve", adminMiddleware, resolveCertRequest);
router.post("/admin/generate", adminMiddleware, generateCertificate);

export default router;

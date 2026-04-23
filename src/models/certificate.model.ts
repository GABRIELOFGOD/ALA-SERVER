import mongoose, { Document, Model, ObjectId } from "mongoose";
export type CertStatus = "pending" | "approved" | "rejected";

export interface ICertificateRequest {
  user: ObjectId;
  course: ObjectId;
  quizScore: number;
  status: CertStatus;
  certNumber?: string;
  requestedAt: Date;
  resolvedAt?: Date;
  cloudinaryUrl?: string;   // PDF stored on Cloudinary
  localPath?: string;       // path on server (/uploads/certs/...)
  downloadedAt?: Date;
}
export interface ICertificateDocument extends ICertificateRequest, Document {}
export interface ICertificateModel extends Model<ICertificateDocument> {}

const certSchema = new mongoose.Schema<ICertificateDocument>({
  user:          { type: mongoose.Schema.Types.ObjectId, ref: "User",   required: true },
  course:        { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
  quizScore:     { type: Number, default: 0 },
  status:        { type: String, enum: ["pending","approved","rejected"], default: "pending" },
  certNumber:    { type: String },
  requestedAt:   { type: Date, default: Date.now },
  resolvedAt:    { type: Date },
  cloudinaryUrl: { type: String },
  localPath:     { type: String },
  downloadedAt:  { type: Date }
}, { timestamps: true });

certSchema.index({ user: 1, course: 1 }, { unique: true });

export const CertificateRequest = mongoose.model<ICertificateDocument, ICertificateModel>("CertificateRequest", certSchema);

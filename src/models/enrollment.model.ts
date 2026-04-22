import mongoose, { Document, Model, ObjectId } from "mongoose";

export interface IEnrollment {
  user: ObjectId;
  course: ObjectId;
  completedModules: ObjectId[];
  isCompleted: boolean;
  completedAt?: Date;
}

export interface IEnrollmentDocument extends IEnrollment, Document {}
export interface IEnrollmentModel extends Model<IEnrollmentDocument> {}

const enrollmentSchema = new mongoose.Schema<IEnrollmentDocument>(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    completedModules: [{ type: mongoose.Schema.Types.ObjectId, ref: "Module" }],
    isCompleted: { type: Boolean, default: false },
    completedAt: { type: Date }
  },
  { timestamps: true }
);

enrollmentSchema.index({ user: 1, course: 1 }, { unique: true });

export const Enrollment = mongoose.model<IEnrollmentDocument, IEnrollmentModel>("Enrollment", enrollmentSchema);

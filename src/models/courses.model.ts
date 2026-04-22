import mongoose, { Document, Model, ObjectId } from "mongoose";

export interface ICourse {
  title: string;
  description?: string;
  thumbnail?: string;
  modules: ObjectId[];
}

export interface ICourseDocument extends ICourse, Document {}
export interface ICourseModel extends Model<ICourseDocument> {}

const courseSchema = new mongoose.Schema<ICourseDocument>(
  {
    title: { type: String, required: true, trim: true },
    description: String,
    thumbnail: String,
    modules: [{ type: mongoose.Schema.Types.ObjectId, ref: "Module" }]
  },
  { timestamps: true }
);

export const Course = mongoose.model<ICourseDocument, ICourseModel>("Course", courseSchema);

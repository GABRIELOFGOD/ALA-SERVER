import mongoose, { Document, Model, ObjectId } from "mongoose";

export interface ITextAnswer { questionId: string; questionText: string; answer: string; }

export interface IModuleQuizAttempt {
  user: ObjectId;
  quiz: ObjectId;
  module: ObjectId;
  course: ObjectId;
  answers: ITextAnswer[];
  submittedAt: Date;
  reviewedAt?: Date;
  reviewNote?: string;   // admin feedback
}

export interface IModuleQuizAttemptDocument extends IModuleQuizAttempt, Document {}
export interface IModuleQuizAttemptModel extends Model<IModuleQuizAttemptDocument> {}

const attemptSchema = new mongoose.Schema<IModuleQuizAttemptDocument>({
  user:        { type: mongoose.Schema.Types.ObjectId, ref: "User",   required: true },
  quiz:        { type: mongoose.Schema.Types.ObjectId, ref: "Quiz",   required: true },
  module:      { type: mongoose.Schema.Types.ObjectId, ref: "Module", required: true },
  course:      { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
  answers:     [{ questionId: String, questionText: String, answer: String }],
  submittedAt: { type: Date, default: Date.now },
  reviewedAt:  { type: Date },
  reviewNote:  { type: String }
}, { timestamps: true });

export const ModuleQuizAttempt = mongoose.model<IModuleQuizAttemptDocument, IModuleQuizAttemptModel>(
  "ModuleQuizAttempt", attemptSchema
);

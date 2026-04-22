import mongoose, { Document, Model, ObjectId } from "mongoose";

export interface IQuizAttempt {
  user: ObjectId;
  quiz: ObjectId;
  course: ObjectId;
  answers: { questionId: string; selectedIndex: number }[];
  score: number;         // percentage
  passed: boolean;
  attemptNumber: number;
  completedAt: Date;
}

export interface IQuizAttemptDocument extends IQuizAttempt, Document {}
export interface IQuizAttemptModel extends Model<IQuizAttemptDocument> {}

const attemptSchema = new mongoose.Schema<IQuizAttemptDocument>({
  user:    { type: mongoose.Schema.Types.ObjectId, ref: "User",   required: true },
  quiz:    { type: mongoose.Schema.Types.ObjectId, ref: "Quiz",   required: true },
  course:  { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
  answers: [{ questionId: String, selectedIndex: Number }],
  score:         { type: Number, required: true },
  passed:        { type: Boolean, required: true },
  attemptNumber: { type: Number, default: 1 },
  completedAt:   { type: Date, default: Date.now }
}, { timestamps: true });

export const QuizAttempt = mongoose.model<IQuizAttemptDocument, IQuizAttemptModel>("QuizAttempt", attemptSchema);

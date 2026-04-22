import mongoose, { Document, Model, ObjectId } from "mongoose";

export interface IQuizOption { text: string; isCorrect: boolean; }
export interface IQuizQuestion { question: string; options: IQuizOption[]; }

export interface IQuiz {
  course?: ObjectId;
  module?: ObjectId;
  type: "mcq" | "text";   // mcq = course quiz, text = module quiz
  title: string;
  questions: IQuizQuestion[];
  passingScore: number;
  isPublished: boolean;
}

export interface IQuizDocument extends IQuiz, Document {}
export interface IQuizModel extends Model<IQuizDocument> {}

const QuizOptionSchema = new mongoose.Schema<IQuizOption>(
  { text: { type: String, required: true }, isCorrect: { type: Boolean, default: false } },
  { _id: false }
);

const QuizQuestionSchema = new mongoose.Schema<IQuizQuestion>({
  question: { type: String, required: true },
  options:  { type: [QuizOptionSchema], default: [] }  // empty for text quizzes
}, { _id: true });

const quizSchema = new mongoose.Schema<IQuizDocument>({
  course:       { type: mongoose.Schema.Types.ObjectId, ref: "Course", default: null },
  module:       { type: mongoose.Schema.Types.ObjectId, ref: "Module", default: null },
  type:         { type: String, enum: ["mcq", "text"], default: "mcq" },
  title:        { type: String, required: true },
  questions:    { type: [QuizQuestionSchema], default: [] },
  passingScore: { type: Number, default: 70, min: 0, max: 100 },
  isPublished:  { type: Boolean, default: true }
}, { timestamps: true });

export const Quiz = mongoose.model<IQuizDocument, IQuizModel>("Quiz", quizSchema);

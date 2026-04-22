import mongoose, { Document, Model, ObjectId } from "mongoose";

export interface ILesson {
  _id?: mongoose.Types.ObjectId;
  title: string;
  description?: string;
  videoUrl: string;
  order: number;
}

export interface IModule {
  title: string;
  description?: string;
  videoUrl?: string;     // optional — module may be a container with lessons only
  order: number;
  course: ObjectId;
  lessons: ILesson[];    // sub-lessons inside this module
}

export interface IModuleDocument extends IModule, Document {}
export interface IModuleModel extends Model<IModuleDocument> {}

const LessonSchema = new mongoose.Schema<ILesson>({
  title:       { type: String, required: true },
  description: String,
  videoUrl:    { type: String, required: true },
  order:       { type: Number, default: 0 }
});

const moduleSchema = new mongoose.Schema<IModuleDocument>({
  title:       { type: String, required: true, trim: true },
  description: String,
  videoUrl:    { type: String, trim: true },
  order:       { type: Number, default: 0 },
  course:      { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
  lessons:     { type: [LessonSchema], default: [] }
}, { timestamps: true });

export const Module = mongoose.model<IModuleDocument, IModuleModel>("Module", moduleSchema);

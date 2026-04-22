import mongoose, { Document, Model } from "mongoose";

export type ResourceType = "blog" | "video" | "framework" | "case-study" | "pdf" | "other";

export interface IResource {
  title: string;
  description?: string;
  type: ResourceType;
  url?: string;       // external link or video URL
  image?: string;
  tags: string[];
  isPublished: boolean;
  createdBy: mongoose.Types.ObjectId;
}
export interface IResourceDocument extends IResource, Document {}
export interface IResourceModel extends Model<IResourceDocument> {}

const resourceSchema = new mongoose.Schema<IResourceDocument>({
  title:       { type: String, required: true, trim: true },
  description: String,
  type:        { type: String, enum: ["blog","video","framework","case-study","pdf","other"], required: true },
  url:         String,
  image:       String,
  tags:        [{ type: String }],
  isPublished: { type: Boolean, default: true },
  createdBy:   { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true });

export const Resource = mongoose.model<IResourceDocument, IResourceModel>("Resource", resourceSchema);

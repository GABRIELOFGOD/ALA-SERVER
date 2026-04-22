import mongoose, { Document, Model } from "mongoose";

export interface IEvent {
  title: string;
  description?: string;
  date: Date;
  time?: string;
  location?: string;
  isOnline: boolean;
  meetingUrl?: string;
  image?: string;
  isPublished: boolean;
  createdBy: mongoose.Types.ObjectId;
}
export interface IEventDocument extends IEvent, Document {}
export interface IEventModel extends Model<IEventDocument> {}

const eventSchema = new mongoose.Schema<IEventDocument>({
  title:       { type: String, required: true, trim: true },
  description: String,
  date:        { type: Date, required: true },
  time:        String,
  location:    String,
  isOnline:    { type: Boolean, default: false },
  meetingUrl:  String,
  image:       String,
  isPublished: { type: Boolean, default: true },
  createdBy:   { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true });

export const Event = mongoose.model<IEventDocument, IEventModel>("Event", eventSchema);

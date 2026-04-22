/* eslint-disable @typescript-eslint/no-explicit-any */
import { Request, Response } from "express";
import { errorServer } from "../lib/utils";
import { Event } from "../models/event.model";
import { Resource } from "../models/resource.model";

const uid = (req: Request) => (req.user!._id as any).toString() as string;

// ════════════════════════════════════════
//  EVENTS
// ════════════════════════════════════════

export const createEvent = async (req: Request, res: Response) => {
  try {
    const { title, description, date, time, location, isOnline, meetingUrl, image } = req.body;
    if (!title || !date) return errorServer({ status: 400, res, message: "Title and date are required" });
    const event = await Event.create({ title, description, date, time, location, isOnline: !!isOnline, meetingUrl, image, createdBy: uid(req) });
    return res.status(201).json({ message: "Event created", data: event });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

export const updateEvent = async (req: Request, res: Response) => {
  try {
    const event = await Event.findByIdAndUpdate(req.params.eventId, req.body as any, { new: true });
    if (!event) return errorServer({ status: 404, res, message: "Event not found" });
    return res.json({ message: "Event updated", data: event });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

export const deleteEvent = async (req: Request, res: Response) => {
  try {
    const event = await Event.findByIdAndDelete(req.params.eventId);
    if (!event) return errorServer({ status: 404, res, message: "Event not found" });
    return res.json({ message: "Event deleted" });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

export const getEvents = async (req: Request, res: Response) => {
  try {
    const filter: any = { isPublished: true };
    if (req.query.date) {
      const d = new Date(req.query.date as string);
      const next = new Date(d); next.setDate(next.getDate() + 1);
      filter.date = { $gte: d, $lt: next };
    }
    const events = await Event.find(filter).sort({ date: 1 }).lean();
    return res.json({ data: events });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

export const adminGetEvents = async (_req: Request, res: Response) => {
  try {
    const events = await Event.find().sort({ date: -1 }).lean();
    return res.json({ data: events });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ════════════════════════════════════════
//  RESOURCES
// ════════════════════════════════════════

export const createResource = async (req: Request, res: Response) => {
  try {
    const { title, description, type, url, image, tags } = req.body;
    if (!title || !type) return errorServer({ status: 400, res, message: "Title and type are required" });
    const resource = await Resource.create({ title, description, type, url, image, tags: tags || [], createdBy: uid(req) });
    return res.status(201).json({ message: "Resource created", data: resource });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

export const updateResource = async (req: Request, res: Response) => {
  try {
    const resource = await Resource.findByIdAndUpdate(req.params.resourceId, req.body as any, { new: true });
    if (!resource) return errorServer({ status: 404, res, message: "Resource not found" });
    return res.json({ message: "Resource updated", data: resource });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

export const deleteResource = async (req: Request, res: Response) => {
  try {
    const resource = await Resource.findByIdAndDelete(req.params.resourceId);
    if (!resource) return errorServer({ status: 404, res, message: "Resource not found" });
    return res.json({ message: "Resource deleted" });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

export const getResources = async (req: Request, res: Response) => {
  try {
    const filter: any = { isPublished: true };
    if (req.query.type) filter.type = req.query.type;
    const resources = await Resource.find(filter).sort({ createdAt: -1 }).lean();
    return res.json({ data: resources });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

export const adminGetResources = async (_req: Request, res: Response) => {
  try {
    const resources = await Resource.find().sort({ createdAt: -1 }).lean();
    return res.json({ data: resources });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

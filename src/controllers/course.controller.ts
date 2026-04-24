/* eslint-disable @typescript-eslint/no-explicit-any */
import { Request, Response } from "express";
import { errorServer } from "../lib/utils";
import { Course } from "../models/courses.model";
import { Module } from "../models/module.model";
import { Enrollment } from "../models/enrollment.model";
import { User } from "../models/users.model";
import { checkUrl } from "../lib/validations";

const uid = (req: Request) => (req.user!._id as any).toString() as string;

// ── Admin: CRUD Course ────────────────────────────────────────
export const postCourse = async (req: Request, res: Response) => {
  try {
    const { title, description, thumbnail } = req.body;
    if (!title) return errorServer({ status: 400, message: "Title is required", res });
    const exists = await Course.findOne({ title } as any);
    if (exists) return errorServer({ status: 409, message: "A course with this title already exists", res });
    const course = await Course.create({ title, description, thumbnail });
    return res.status(201).json({ message: "Course created successfully", data: course });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

export const updateCourse = async (req: Request, res: Response) => {
  try {
    const { title, description, thumbnail } = req.body;
    const course = await Course.findByIdAndUpdate(
      req.params.courseId, { title, description, thumbnail } as any, { new: true, runValidators: true }
    );
    if (!course) return errorServer({ status: 404, res, message: "Course not found" });
    return res.json({ message: "Course updated", data: course });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

export const deleteCourse = async (req: Request, res: Response) => {
  try {
    const course = await Course.findByIdAndDelete(req.params.courseId);
    if (!course) return errorServer({ status: 404, res, message: "Course not found" });
    await Module.deleteMany({ course: req.params.courseId } as any);
    return res.json({ message: "Course deleted" });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── Admin: CRUD Module ────────────────────────────────────────
export const postCourseModule = async (req: Request, res: Response) => {
  try {
    const { courseId } = req.params;
    const { title, description, videoUrl, order } = req.body;
    if (!title) return errorServer({ status: 400, res, message: "Title is required" });
    if (videoUrl && !checkUrl(videoUrl)) return errorServer({ status: 400, res, message: "Invalid video URL" });
    const course = await Course.findById(courseId);
    if (!course) return errorServer({ status: 404, message: "Course not found", res });
    const mod = await Module.create({ title, description, videoUrl: videoUrl || "", order: order ?? 0, course: courseId } as any);
    await Course.findByIdAndUpdate(courseId, { $push: { modules: mod._id } } as any);
    return res.status(201).json({ message: "Module added", data: mod });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

export const updateModule = async (req: Request, res: Response) => {
  try {
    const { title, description, videoUrl, order } = req.body;
    if (videoUrl && !checkUrl(videoUrl)) return errorServer({ status: 400, res, message: "Invalid video URL" });
    const mod = await Module.findByIdAndUpdate(
      req.params.moduleId, { title, description, videoUrl, order } as any, { new: true }
    );
    if (!mod) return errorServer({ status: 404, res, message: "Module not found" });
    return res.json({ message: "Module updated", data: mod });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

export const deleteModule = async (req: Request, res: Response) => {
  try {
    const mod = await Module.findByIdAndDelete(req.params.moduleId);
    if (!mod) return errorServer({ status: 404, res, message: "Module not found" });
    await Course.findByIdAndUpdate(mod.course.toString(), { $pull: { modules: mod._id } } as any);
    return res.json({ message: "Module deleted" });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── Admin: CRUD Lesson (sub-module) ──────────────────────────
export const addLesson = async (req: Request, res: Response) => {
  try {
    const { moduleId } = req.params;
    const { title, description, videoUrl, order } = req.body;
    if (!title || !videoUrl) return errorServer({ status: 400, res, message: "Title and video URL required" });
    if (!checkUrl(videoUrl)) return errorServer({ status: 400, res, message: "Invalid video URL" });
    const mod = await Module.findByIdAndUpdate(
      moduleId,
      { $push: { lessons: { title, description, videoUrl, order: order ?? 0 } } } as any,
      { new: true }
    );
    if (!mod) return errorServer({ status: 404, res, message: "Module not found" });
    return res.status(201).json({ message: "Lesson added", data: mod });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

export const updateLesson = async (req: Request, res: Response) => {
  try {
    const { moduleId, lessonId } = req.params;
    const { title, description, videoUrl, order } = req.body;
    const mod = await Module.findOneAndUpdate(
      { _id: moduleId, "lessons._id": lessonId } as any,
      { $set: { "lessons.$.title": title, "lessons.$.description": description, "lessons.$.videoUrl": videoUrl, "lessons.$.order": order } } as any,
      { new: true }
    );
    if (!mod) return errorServer({ status: 404, res, message: "Lesson not found" });
    return res.json({ message: "Lesson updated", data: mod });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

export const deleteLesson = async (req: Request, res: Response) => {
  try {
    const { moduleId, lessonId } = req.params;
    const mod = await Module.findByIdAndUpdate(
      moduleId,
      { $pull: { lessons: { _id: lessonId } } } as any,
      { new: true }
    );
    if (!mod) return errorServer({ status: 404, res, message: "Module not found" });
    return res.json({ message: "Lesson deleted" });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── Public: Courses ───────────────────────────────────────────
export const getAllCourses = async (_req: Request, res: Response) => {
  try {
    const courses = await Course.find().populate("modules").lean();
    return res.json({ data: courses });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

export const getCourse = async (req: Request, res: Response) => {
  try {
    const course = await Course.findById(req.params.courseId)
      .populate({ path: "modules", options: { sort: { order: 1 } } })
      .lean();
    if (!course) return errorServer({ status: 404, res, message: "Course not found" });
    return res.json({ data: course });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── User: Enroll ──────────────────────────────────────────────
export const enrollCourse = async (req: Request, res: Response) => {
  try {
    const userId = uid(req);
    const { courseId } = req.params;
    const course = await Course.findById(courseId);
    if (!course) return errorServer({ status: 404, res, message: "Course not found" });
    const already = await Enrollment.findOne({ user: userId, course: courseId } as any);
    if (already) return errorServer({ status: 409, res, message: "Already enrolled" });
    await Enrollment.create({ user: userId, course: courseId } as any);
    await User.findByIdAndUpdate(userId, { $addToSet: { enrolledCourses: courseId } } as any);
    return res.status(201).json({ message: "Enrolled successfully" });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── User: Mark module complete (FIX: strict check, no race condition) ─────
export const completeModule = async (req: Request, res: Response) => {
  try {
    const userId = uid(req);
    const { courseId, moduleId } = req.params;

    // Use findOneAndUpdate atomically to prevent duplicates
    const enrollment = await Enrollment.findOneAndUpdate(
      {
        user:   userId,
        course: courseId,
        completedModules: { $ne: moduleId }  // only add if not already in array
      } as any,
      { $addToSet: { completedModules: moduleId } } as any,
      { new: true }
    );

    // If null: either not enrolled OR module already completed
    let currentEnrollment = enrollment;
    if (!currentEnrollment) {
      currentEnrollment = await Enrollment.findOne({ user: userId, course: courseId } as any);
      if (!currentEnrollment) return errorServer({ status: 404, res, message: "Not enrolled" });
      // Module was already marked done — just return current state
    }

    const course = await Course.findById(courseId);
    const total  = course?.modules?.length ?? 0;
    const progress = total > 0 ? Math.round((currentEnrollment.completedModules.length / total) * 100) : 0;

    // Mark course complete if all modules done
    if (total > 0 && currentEnrollment.completedModules.length >= total && !currentEnrollment.isCompleted) {
      currentEnrollment.isCompleted = true;
      currentEnrollment.completedAt = new Date();
      await currentEnrollment.save();
      await User.findByIdAndUpdate(userId, { $addToSet: { completedCourses: courseId } } as any);
    }

    return res.json({
      message: "Module complete",
      data: {
        completedModules: currentEnrollment.completedModules,
        isCompleted: currentEnrollment.isCompleted,
        progress
      }
    });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── User: Get my enrollments ──────────────────────────────────
export const getMyEnrollments = async (req: Request, res: Response) => {
  try {
    const userId = uid(req);
    const enrollments = await Enrollment.find({ user: userId } as any)
      .populate({ path: "course", populate: { path: "modules" } }).lean();
    return res.json({ data: enrollments });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── Admin: Stats ──────────────────────────────────────────────
export const getAdminStats = async (_req: Request, res: Response) => {
  try {
    const { CertificateRequest } = await import("../models/certificate.model");
    const [totalUsers, totalCourses, totalEnrollments, pendingCerts] = await Promise.all([
      User.countDocuments({ role: "USER" } as any),
      Course.countDocuments(),
      Enrollment.countDocuments(),
      CertificateRequest.countDocuments({ status: "pending" } as any)
    ]);
    return res.json({ data: { totalUsers, totalCourses, totalEnrollments, pendingCerts } });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

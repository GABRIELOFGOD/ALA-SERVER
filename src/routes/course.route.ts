import { Router } from "express";
import { getAllCourses, getCourse, postCourse, updateCourse, postCourseModule, updateModule, deleteModule, deleteCourse, addLesson, updateLesson, deleteLesson, enrollCourse, completeModule, getMyEnrollments, getAdminStats } from "../controllers/course.controller";
import { getUserMiddleware, adminMiddleware } from "../middleware/user.middleware";

const router = Router();

// Public
router.get("/", getAllCourses);
router.get("/admin/stats", adminMiddleware, getAdminStats);
router.get("/user/enrollments", getUserMiddleware, getMyEnrollments);
router.get("/:courseId", getCourse);

// User
router.post("/:courseId/enroll", getUserMiddleware, enrollCourse);
router.post("/:courseId/module/:moduleId/complete", getUserMiddleware, completeModule);

// Admin - courses
router.post("/", adminMiddleware, postCourse);
router.put("/:courseId", adminMiddleware, updateCourse);
router.delete("/:courseId", adminMiddleware, deleteCourse);

// Admin - modules
router.post("/:courseId/module", adminMiddleware, postCourseModule);
router.put("/module/:moduleId", adminMiddleware, updateModule);
router.delete("/module/:moduleId", adminMiddleware, deleteModule);

// Admin - lessons (sub-modules)
router.post("/module/:moduleId/lesson", adminMiddleware, addLesson);
router.put("/module/:moduleId/lesson/:lessonId", adminMiddleware, updateLesson);
router.delete("/module/:moduleId/lesson/:lessonId", adminMiddleware, deleteLesson);

export default router;

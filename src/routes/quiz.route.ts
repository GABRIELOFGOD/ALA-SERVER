import { Router } from "express";
import {
  createQuiz, updateQuiz, deleteQuiz,
  addQuestion, updateQuestion, deleteQuestion,
  getCourseQuiz, getModuleQuiz, adminGetModuleQuizzes,
  submitQuiz, submitModuleQuiz,
  getMyAttempts, getMyModuleAttempt, emailQuizScore,
  adminGetAttempts, adminGetModuleAttempts, adminGetCourseModuleAttempts,
  adminGetCourseQuizzes
} from "../controllers/quiz.controller";
import { getUserMiddleware, adminMiddleware } from "../middleware/user.middleware";

const router = Router();

// Public
router.get("/course/:courseId",  getCourseQuiz);
router.get("/module/:moduleId",  getModuleQuiz);

// Admin — quiz management
router.get("/admin/module/:moduleId",              adminMiddleware, adminGetModuleQuizzes);
router.get("/admin/course/:courseId", adminMiddleware, adminGetCourseQuizzes);
router.get("/admin/attempts/quiz/:quizId",         adminMiddleware, adminGetAttempts);
router.get("/admin/attempts/module/:moduleId",     adminMiddleware, adminGetModuleAttempts);
router.get("/admin/attempts/course/:courseId",     adminMiddleware, adminGetCourseModuleAttempts);
router.post("/",                                   adminMiddleware, createQuiz);
router.put("/:quizId",                             adminMiddleware, updateQuiz);
router.delete("/:quizId",                          adminMiddleware, deleteQuiz);
router.post("/:quizId/question",                   adminMiddleware, addQuestion);
router.put("/:quizId/question/:questionId",        adminMiddleware, updateQuestion);
router.delete("/:quizId/question/:questionId",     adminMiddleware, deleteQuestion);

// User
router.post("/submit",               getUserMiddleware, submitQuiz);
router.post("/submit-module",        getUserMiddleware, submitModuleQuiz);
router.get("/attempts/:quizId",      getUserMiddleware, getMyAttempts);
router.get("/module-attempt/:quizId",getUserMiddleware, getMyModuleAttempt);
router.post("/attempts/:attemptId/email-score", getUserMiddleware, emailQuizScore);

export default router;

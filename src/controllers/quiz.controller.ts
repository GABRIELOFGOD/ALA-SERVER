/* eslint-disable @typescript-eslint/no-explicit-any */
import { Request, Response } from "express";
import { errorServer } from "../lib/utils";
import { Quiz } from "../models/quiz.model";
import { QuizAttempt } from "../models/quizAttempt.model";
import { ModuleQuizAttempt } from "../models/moduleQuizAttempt.model";
import { Enrollment } from "../models/enrollment.model";
import { Course } from "../models/courses.model";
import { sendQuizScoreEmail } from "../lib/mailer";

const uid = (req: Request) => (req.user!._id as any).toString() as string;

// ── Admin: Create quiz ────────────────────────────────────────
export const createQuiz = async (req: Request, res: Response) => {
  try {
    const { courseId, moduleId, type, title, questions, passingScore } = req.body;
    if (!title || !questions?.length)
      return errorServer({ status: 400, res, message: "Title and at least one question are required" });
    if (!courseId && !moduleId)
      return errorServer({ status: 400, res, message: "Must belong to a course or module" });

    // module quizzes are always text type; course quizzes are always mcq
    const quizType = moduleId ? "text" : "mcq";

    const quiz = await Quiz.create({
      course: courseId || null,
      module: moduleId || null,
      type: quizType,
      title,
      questions,
      passingScore: passingScore ?? 70
    });
    return res.status(201).json({ message: "Quiz created", data: quiz });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── Admin: Update entire quiz ─────────────────────────────────
export const updateQuiz = async (req: Request, res: Response) => {
  try {
    const { quizId } = req.params;
    const { title, questions, passingScore, isPublished } = req.body;
    const quiz = await Quiz.findByIdAndUpdate(quizId,
      { title, questions, passingScore, isPublished } as any,
      { new: true, runValidators: true }
    );
    if (!quiz) return errorServer({ status: 404, res, message: "Quiz not found" });
    return res.json({ message: "Quiz updated", data: quiz });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── Admin: Delete quiz ────────────────────────────────────────
export const deleteQuiz = async (req: Request, res: Response) => {
  try {
    const quiz = await Quiz.findByIdAndDelete(req.params.quizId);
    if (!quiz) return errorServer({ status: 404, res, message: "Quiz not found" });
    return res.json({ message: "Quiz deleted" });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── Admin: Add question to quiz ───────────────────────────────
export const addQuestion = async (req: Request, res: Response) => {
  try {
    const { quizId } = req.params;
    const { question, options } = req.body;
    if (!question) return errorServer({ status: 400, res, message: "Question text is required" });
    const quiz = await Quiz.findByIdAndUpdate(
      quizId,
      { $push: { questions: { question, options: options || [] } } } as any,
      { new: true }
    );
    if (!quiz) return errorServer({ status: 404, res, message: "Quiz not found" });
    return res.json({ message: "Question added", data: quiz });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── Admin: Update a single question ──────────────────────────
export const updateQuestion = async (req: Request, res: Response) => {
  try {
    const { quizId, questionId } = req.params;
    const { question, options } = req.body;
    const quiz = await Quiz.findOneAndUpdate(
      { _id: quizId, "questions._id": questionId } as any,
      { $set: { "questions.$.question": question, "questions.$.options": options || [] } } as any,
      { new: true }
    );
    if (!quiz) return errorServer({ status: 404, res, message: "Question not found" });
    return res.json({ message: "Question updated", data: quiz });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── Admin: Delete a single question ──────────────────────────
export const deleteQuestion = async (req: Request, res: Response) => {
  try {
    const { quizId, questionId } = req.params;
    const quiz = await Quiz.findByIdAndUpdate(
      quizId,
      { $pull: { questions: { _id: questionId } } } as any,
      { new: true }
    );
    if (!quiz) return errorServer({ status: 404, res, message: "Quiz not found" });
    return res.json({ message: "Question deleted", data: quiz });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── Admin: Get all module quiz attempts (for review) ──────────
export const adminGetModuleAttempts = async (req: Request, res: Response) => {
  try {
    const { moduleId } = req.params;
    const attempts = await ModuleQuizAttempt.find({ module: moduleId } as any)
      .populate("user", "name email")
      .populate("quiz", "title")
      .sort({ submittedAt: -1 }).lean();
    return res.json({ data: attempts });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── Admin: Get all module attempts for a course ───────────────
export const adminGetCourseModuleAttempts = async (req: Request, res: Response) => {
  try {
    const { courseId } = req.params;
    const attempts = await ModuleQuizAttempt.find({ course: courseId } as any)
      .populate("user", "name email")
      .populate("quiz", "title")
      .populate("module", "title")
      .sort({ submittedAt: -1 }).lean();
    return res.json({ data: attempts });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── Public: Get course quiz (MCQ, strip isCorrect) ────────────
export const getCourseQuiz = async (req: Request, res: Response) => {
  try {
    const quiz = await Quiz.findOne({ course: req.params.courseId, module: null, type: "mcq", isPublished: true } as any).lean();
    if (!quiz) return res.json({ data: null });
    const safe = {
      ...quiz,
      questions: quiz.questions.map(q => ({
        ...q,
        options: q.options.map(o => ({ text: o.text }))
      }))
    };
    return res.json({ data: safe });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── Public: Get module text quizzes ──────────────────────────
export const getModuleQuiz = async (req: Request, res: Response) => {
  try {
    const quizzes = await Quiz.find({ module: req.params.moduleId, isPublished: true } as any).lean();
    // For text quizzes, only send question text (no options/answers)
    const safe = quizzes.map(quiz => ({
      ...quiz,
      questions: quiz.questions.map(q => ({ _id: (q as any)._id, question: q.question }))
    }));
    return res.json({ data: safe });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── Admin: Get module quizzes (with full data) ─────────────────
export const adminGetModuleQuizzes = async (req: Request, res: Response) => {
  try {
    const quizzes = await Quiz.find({ module: req.params.moduleId } as any).lean();
    return res.json({ data: quizzes });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── User: Submit MCQ course quiz ──────────────────────────────
export const submitQuiz = async (req: Request, res: Response) => {
  try {
    const userId = uid(req);
    const { quizId, courseId, answers } = req.body as {
      quizId: string; courseId: string;
      answers: { questionId: string; selectedIndex: number }[];
    };

    const enrollment = await Enrollment.findOne({ user: userId, course: courseId } as any);
    if (!enrollment) return errorServer({ status: 403, res, message: "You must be enrolled in this course" });

    const quiz = await Quiz.findById(quizId);
    if (!quiz) return errorServer({ status: 404, res, message: "Quiz not found" });

    if (quiz.type !== "mcq")
      return errorServer({ status: 400, res, message: "Use the module quiz submission endpoint for text quizzes" });

    // Must have completed all modules
    const course = await Course.findById(courseId).populate("modules");
    const totalModules = course?.modules?.length ?? 0;
    if (enrollment.completedModules.length < totalModules)
      return errorServer({ status: 400, res, message: "Complete all course modules before attempting the quiz" });

    // Grade
    let correct = 0;
    quiz.questions.forEach((q, i) => {
      const answer = answers.find(a => a.questionId === (q as any)._id?.toString() || a.questionId === String(i));
      if (answer !== undefined) {
        const chosen = q.options[answer.selectedIndex];
        if (chosen?.isCorrect) correct++;
      }
    });
    const score  = Math.round((correct / quiz.questions.length) * 100);
    const passed = score >= quiz.passingScore;

    const prevCount = await QuizAttempt.countDocuments({ user: userId, quiz: quizId } as any);
    const attempt   = await QuizAttempt.create({
      user: userId, quiz: quizId, course: courseId,
      answers, score, passed, attemptNumber: prevCount + 1
    } as any);

    const results = quiz.questions.map((q, i) => {
      const answer     = answers.find(a => a.questionId === (q as any)._id?.toString() || a.questionId === String(i));
      const chosen     = answer !== undefined ? q.options[answer.selectedIndex] : null;
      const correctIdx = q.options.findIndex(o => o.isCorrect);
      return {
        question:      q.question,
        yourAnswer:    chosen?.text ?? null,
        correctAnswer: q.options[correctIdx]?.text,
        isCorrect:     !!chosen?.isCorrect
      };
    });

    return res.json({
      message: "Quiz submitted",
      data: { score, passed, passingScore: quiz.passingScore, attemptId: (attempt as any)._id, results, attemptNumber: prevCount + 1 }
    });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── User: Submit module text quiz ─────────────────────────────
export const submitModuleQuiz = async (req: Request, res: Response) => {
  try {
    const userId = uid(req);
    const { quizId, moduleId, courseId, answers } = req.body as {
      quizId: string; moduleId: string; courseId: string;
      answers: { questionId: string; questionText: string; answer: string }[];
    };

    if (!answers?.length) return errorServer({ status: 400, res, message: "No answers provided" });

    const enrollment = await Enrollment.findOne({ user: userId, course: courseId } as any);
    if (!enrollment) return errorServer({ status: 403, res, message: "Not enrolled in this course" });

    // Check if module is unlocked (prev module must be complete)
    const course = await Course.findById(courseId).populate("modules");
    const mods   = (course?.modules as any[]) || [];
    const modIdx = mods.findIndex((m: any) => m._id.toString() === moduleId);
    if (modIdx > 0) {
      const prevModId = mods[modIdx - 1]._id.toString();
      const prevDone  = enrollment.completedModules.some((cm: any) => cm.toString() === prevModId);
      if (!prevDone) return errorServer({ status: 400, res, message: "Complete the previous module first" });
    }

    // Only one attempt per quiz per user (can be overwritten on resubmit)
    await ModuleQuizAttempt.findOneAndDelete({ user: userId, quiz: quizId } as any);
    const attempt = await ModuleQuizAttempt.create({
      user: userId, quiz: quizId, module: moduleId, course: courseId, answers
    } as any);

    return res.status(201).json({ message: "Module quiz submitted for review", data: attempt });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── User: Get my MCQ attempts ─────────────────────────────────
export const getMyAttempts = async (req: Request, res: Response) => {
  try {
    const attempts = await QuizAttempt.find({ user: uid(req), quiz: req.params.quizId } as any)
      .sort({ attemptNumber: -1 }).lean();
    return res.json({ data: attempts });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── User: Get my module quiz attempt ─────────────────────────
export const getMyModuleAttempt = async (req: Request, res: Response) => {
  try {
    const attempt = await ModuleQuizAttempt.findOne({ user: uid(req), quiz: req.params.quizId } as any).lean();
    return res.json({ data: attempt });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── User: Email MCQ quiz score ────────────────────────────────
export const emailQuizScore = async (req: Request, res: Response) => {
  try {
    const userId  = uid(req);
    const attempt = await QuizAttempt.findById(req.params.attemptId)
      .populate<{ user: { _id: any; name: string; email: string } }>("user", "name email")
      .populate<{ quiz: { title: string; passingScore: number } }>("quiz", "title passingScore")
      .populate<{ course: { title: string } }>("course", "title");
    if (!attempt) return errorServer({ status: 404, res, message: "Attempt not found" });
    if ((attempt.user as any)._id?.toString() !== userId)
      return errorServer({ status: 403, res, message: "Forbidden" });
    await sendQuizScoreEmail({
      to: attempt.user.email, name: attempt.user.name,
      courseTitle: attempt.course.title, quizTitle: attempt.quiz.title,
      score: attempt.score, passed: attempt.passed, passingScore: attempt.quiz.passingScore
    });
    return res.json({ message: "Score emailed" });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── Admin: Get MCQ attempts for a quiz ────────────────────────
export const adminGetAttempts = async (req: Request, res: Response) => {
  try {
    const attempts = await QuizAttempt.find({ quiz: req.params.quizId } as any)
      .populate("user", "name email").sort({ completedAt: -1 }).lean();
    return res.json({ data: attempts });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};

// ── Admin: Get course-level quiz (full data, with isCorrect) ─
export const adminGetCourseQuizzes = async (req: Request, res: Response) => {
  try {
    const quizzes = await Quiz.find({ course: req.params.courseId, module: null } as any).lean();
    return res.json({ data: quizzes });
  } catch (error) { return errorServer({ status: 500, res, error }); }
};
import express, { Request, Response } from "express";
import cors from "cors";
import path from "path";
import { config } from "dotenv";
import { errorServer } from "./lib/utils";
import connectDB from "./lib/mongoose";
import morgan from "morgan";
import userRouter from "./routes/users.route";
import courseRouter from "./routes/course.route";
import quizRouter from "./routes/quiz.route";
import certRouter from "./routes/certificate.route";
import contentRouter from "./routes/content.route";

config();
const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));

// Serve uploaded certificates statically (for local fallback)
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));
// Serve public assets (logo, etc.)
app.use("/public", express.static(path.join(process.cwd(), "public")));

const PORT = process.env.PORT || 4400;
connectDB(process.env.MONGODB_URI!);

app.get("/", (_req: Request, res: Response) => res.json({ message: "AI Literacy Africa API v2" }));

app.use("/api/users",        userRouter);
app.use("/api/course",       courseRouter);
app.use("/api/quiz",         quizRouter);
app.use("/api/certificates", certRouter);
app.use("/api/content",      contentRouter);

app.use((_req: Request, res: Response) =>
  errorServer({ status: 404, message: "Route not found", res })
);

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));

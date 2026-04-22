import { NextFunction, Request, Response } from "express";
import { errorServer, signJwt } from "../lib/utils";
import { User } from "../models/users.model";
import { checkEmail, checkStrongPassword } from "../lib/validations";

export const createUsers = async (req: Request, res: Response, _next: NextFunction) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return errorServer({ status: 400, message: "Please provide name, email and password", res });
    if (!checkEmail(email))
      return errorServer({ status: 400, res, message: "Please enter a valid email" });

    const emailExists = await User.findOne({ email });
    if (emailExists)
      return errorServer({ status: 409, message: "User already exists, please login", res });

    if (!checkStrongPassword(password))
      return errorServer({ status: 400, res, message: "Password must be strong (min 8 chars, uppercase, number, symbol)" });

    const newUser = await User.create({ name, email, password });
    return res.status(201).json({
      message: "Account created successfully",
      data: { name: newUser.name, email: newUser.email, id: newUser._id }
    });
  } catch (error) {
    return errorServer({ status: 500, res, error });
  }
};

export const userLogin = async (req: Request, res: Response, _next: NextFunction) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return errorServer({ status: 400, res, message: "Please provide email and password" });

    const user = await User.findOne({ email }).select("+password");
    if (!user) return errorServer({ status: 400, res, message: "Invalid credentials" });

    const correct = await user.comparePassword(password);
    if (!correct) return errorServer({ status: 400, res, message: "Invalid credentials" });

    const token = signJwt({ id: user._id.toString(), email: user.email });
    return res.json({
      message: "Login successful",
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role }
    });
  } catch (error) {
    return errorServer({ status: 500, res, error });
  }
};

export const userProfile = async (req: Request, res: Response) => {
  try {
    const user = await User.findById(req.user?._id)
      .populate("enrolledCourses", "title description thumbnail")
      .populate("completedCourses", "title description thumbnail");
    return res.json({ data: user });
  } catch (error) {
    return errorServer({ status: 500, res, error });
  }
};

// Admin: get all users with counts
export const getAllUsers = async (_req: Request, res: Response) => {
  try {
    const users = await User.find({ role: "USER" }).select("-password").lean();
    const total = users.length;
    return res.json({ data: { users, total } });
  } catch (error) {
    return errorServer({ status: 500, res, error });
  }
};

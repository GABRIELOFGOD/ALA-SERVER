import { NextFunction, Request, Response } from "express";
import { errorServer } from "../lib/utils";
import { verify } from "jsonwebtoken";
import { User, UserRole } from "../models/users.model";

export const getUserMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers['authorization'];
    if (!authHeader) return errorServer({ status: 401, message: "Please login", res });

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer')
      return errorServer({ status: 401, message: 'Invalid Authorization header format', res });

    const token = parts[1];
    if (!token) return errorServer({ status: 401, message: 'Token is missing', res });

    const decoded = verify(token, process.env.JWT_SECRET!) as { id: string };
    const user = await User.findById(decoded.id);
    if (!user) return errorServer({ status: 401, message: "User not found", res });

    req.user = user;
    next();
  } catch (error) {
    return errorServer({ status: 401, message: "Invalid or expired token", res });
  }
};

export const adminMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  await getUserMiddleware(req, res, () => {
    if (req.user?.role !== UserRole.ADMIN)
      return errorServer({ status: 403, message: "Access denied. Admins only.", res });
    next();
  });
};

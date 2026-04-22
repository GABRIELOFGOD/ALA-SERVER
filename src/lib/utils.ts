import { Response } from "express";
import jwt from "jsonwebtoken";
import { config } from "dotenv";

config();

export const errorServer = ({status, message, error, res}: {status: number, message?: string, error?: Error | unknown, res: Response}) => {
  res.status(status).json({ message, error });
}

export const signJwt = (payload: { id: string, email: string }) => {
  return jwt.sign(payload, process.env.JWT_SECRET!, {
    expiresIn : "7d"
  });
}
import { isEmail, isStrongPassword, isURL } from "validator";

export const checkStrongPassword = (password: string): boolean => isStrongPassword(password);

export const checkEmail = (email: string): boolean => isEmail(email);

export const checkUrl = (url: string): boolean => isURL(url);
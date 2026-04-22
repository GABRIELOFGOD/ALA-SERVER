import { Router } from "express";
import { createUsers, userLogin, userProfile, getAllUsers } from "../controllers/users.controllers";
import { getUserMiddleware, adminMiddleware } from "../middleware/user.middleware";

const router = Router();

router.post("/", createUsers);
router.post("/login", userLogin);
router.get("/profile", getUserMiddleware, userProfile);
router.get("/all", adminMiddleware, getAllUsers);

export default router;

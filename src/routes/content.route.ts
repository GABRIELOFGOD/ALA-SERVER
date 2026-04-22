import { Router } from "express";
import { createEvent, updateEvent, deleteEvent, getEvents, adminGetEvents, createResource, updateResource, deleteResource, getResources, adminGetResources } from "../controllers/content.controller";
import { adminMiddleware } from "../middleware/user.middleware";

const router = Router();

// Events - public
router.get("/events", getEvents);
// Events - admin
router.get("/admin/events", adminMiddleware, adminGetEvents);
router.post("/events", adminMiddleware, createEvent);
router.put("/events/:eventId", adminMiddleware, updateEvent);
router.delete("/events/:eventId", adminMiddleware, deleteEvent);

// Resources - public
router.get("/resources", getResources);
// Resources - admin
router.get("/admin/resources", adminMiddleware, adminGetResources);
router.post("/resources", adminMiddleware, createResource);
router.put("/resources/:resourceId", adminMiddleware, updateResource);
router.delete("/resources/:resourceId", adminMiddleware, deleteResource);

export default router;

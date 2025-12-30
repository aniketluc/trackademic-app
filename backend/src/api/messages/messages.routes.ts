import { Router } from "express";
import {
  getConversationsController,
  getMessagesController,
  sendMessageController,
  getUnreadCountController,
} from "./messages.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";

const router: Router = Router();

// All routes require authentication
router.use(authenticate);

// Get all conversations for the current user
router.get("/", getConversationsController);

// Get unread message count
router.get("/unread/count", getUnreadCountController);

// Get messages in a specific conversation
router.get("/:conversationId", getMessagesController);

// Send a message
router.post("/send", sendMessageController);

export { router as messagesRoutes };
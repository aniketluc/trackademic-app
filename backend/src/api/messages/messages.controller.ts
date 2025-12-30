import { Request, Response } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import { getConversations, getMessages, sendMessage, markMessagesAsRead, getUnreadMessageCount } from "./messages.service.js";
import { getOrCreateConversation } from "./messages.service.js";

export const getConversationsController = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ error: "User not authenticated" });
    }
    const conversations = await getConversations(userId);
    
    res.json(conversations);
  } catch (error) {
    console.error("Error fetching conversations:", error);
    res.status(500).json({ error: "Failed to fetch conversations" });
  }
};

export const getMessagesController = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ error: "User not authenticated" });
    }
    
    const conversationId = parseInt(req.params.conversationId || "");
    
    if (isNaN(conversationId)) {
      return res.status(400).json({ error: "Invalid conversation ID" });
    }

    const messages = await getMessages(conversationId, userId);
    
    // Mark messages as read
    await markMessagesAsRead(conversationId, userId);
    
    res.json(messages);
  } catch (error) {
    console.error("Error fetching messages:", error);
    res.status(500).json({ error: "Failed to fetch messages" });
  }
};

export const sendMessageController = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ error: "User not authenticated" });
    }
    
    const { receiverId, content } = req.body;

    if (!receiverId || !content?.trim()) {
      return res.status(400).json({ error: "Receiver ID and content are required" });
    }

    const receiverIdNum = parseInt(receiverId);
    if (isNaN(receiverIdNum)) {
      return res.status(400).json({ error: "Invalid receiver ID" });
    }

    // Get or create conversation
    const conversationId = await getOrCreateConversation(userId, receiverIdNum);

    const message = await sendMessage(conversationId, userId, receiverIdNum, content.trim());
    
    res.status(201).json(message);
  } catch (error) {
    console.error("Error sending message:", error);
    res.status(500).json({ error: "Failed to send message" });
  }
};

export const getUnreadCountController = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) {
      return res.status(401).json({ error: "User not authenticated" });
    }
    
    const unreadCount = await getUnreadMessageCount(userId);
    
    res.json({ unreadCount });
  } catch (error) {
    console.error("Error fetching unread count:", error);
    res.status(500).json({ error: "Failed to fetch unread count" });
  }
};
import { Response } from "express";
import { AuthRequest } from "../../middleware/auth.middleware.js";
import {
  getNotifications,
  getUnreadCount,
  markAllAsRead,
  markAsRead,
} from "./notifications.service.js";

export const getMyNotifications = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const notifications = await getNotifications(userId);
    res.json(notifications);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
};

export const getMyUnreadCount = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const count = await getUnreadCount(userId);
    res.json({ count });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
};

export const markNotificationRead = async (req: AuthRequest, res: Response) => {
  try {
    const notificationId = req.params.id as string;
    const userId = req.user!.id;
    await markAsRead(notificationId, userId);
    res.json({ message: "Notification marked as read" });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
};

export const markAllNotificationsRead = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const userId = req.user!.id;
    await markAllAsRead(userId);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
};

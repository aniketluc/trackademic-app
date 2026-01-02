import { and, desc, eq, count } from "drizzle-orm";
import { db } from "../../db/index.js";
import { notificationsTable } from "../../db/schema/notifications.js";
import { usersTable } from "../../db/schema/users.js";
import { sendRealTimeNotification } from "../../utils/socket-emitter.js";
import { signUrl } from "../../utils/s3.js";

type NotificationType = "connection_request" | "connection_accepted" | "new_message" | "post_like" | "post_comment";

export const createNotification = async (
  recipientId: string,
  senderId: string,
  type: NotificationType,
  content?: string,
  referenceId?: string
) => {
  // Check if duplicate notification exists (optional, mostly for requests)
  // For now, let's allow it but maybe limit frequency in future

  const [notification] = await db
    .insert(notificationsTable)
    .values({
      recipientId,
      senderId,
      type,
      content,
      referenceId,
    })
    .returning();

  // Fetch sender details for real-time payload
  const sender = await db.query.usersTable.findFirst({
      where: eq(usersTable.id, senderId),
      columns: {
          id: true,
          name: true,
          image: true
      }
  });
  
  if (sender && sender.image) {
      sender.image = await signUrl(sender.image);
  }

  // Emit socket event
  sendRealTimeNotification(recipientId, {
    ...notification,
    sender
  });

  return notification;
};

export const getNotifications = async (userId: string) => {
// ...
  const notifications = await db
    .select({
      id: notificationsTable.id,
      type: notificationsTable.type,
      content: notificationsTable.content,
      isRead: notificationsTable.isRead,
      createdAt: notificationsTable.createdAt,
      referenceId: notificationsTable.referenceId,
      sender: {
        id: usersTable.id,
        name: usersTable.name,
        username: usersTable.username,
        image: usersTable.image,
      },
    })
    .from(notificationsTable)
    .leftJoin(usersTable, eq(usersTable.id, notificationsTable.senderId))
    .where(eq(notificationsTable.recipientId, userId))
    .orderBy(desc(notificationsTable.createdAt))
    .limit(50); // Limit to last 50

  // Sign URLs
  await Promise.all(
    notifications.map(async (n) => {
      if (n.sender?.image) {
        n.sender.image = await signUrl(n.sender.image);
      }
    })
  );

  return notifications;
};

export const markAsRead = async (notificationId: string, userId: string) => {
  await db
    .update(notificationsTable)
    .set({ isRead: true })
    .where(
      and(
        eq(notificationsTable.id, notificationId),
        eq(notificationsTable.recipientId, userId)
      )
    );
};

export const markAllAsRead = async (userId: string) => {
    await db
        .update(notificationsTable)
        .set({ isRead: true })
        .where(eq(notificationsTable.recipientId, userId));
}

export const getUnreadCount = async (userId: string) => {
  const [result] = await db
    .select({ count: count() })
    .from(notificationsTable)
    .where(
      and(
        eq(notificationsTable.recipientId, userId),
        eq(notificationsTable.isRead, false)
      )
    );
    
  return result?.count || 0;
};

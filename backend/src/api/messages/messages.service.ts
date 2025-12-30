import { and, desc, eq, or } from "drizzle-orm";
import { db } from "../../db/index.js";
import { conversationsTable, messagesTable } from "../../db/schema/messages.js";
import { usersTable } from "../../db/schema/users.js";
import { followsTable } from "../../db/schema/follows.js";
import { createNotification } from "../notifications/notifications.service.js";
import { signUrl } from "../../utils/s3.js";

export const getOrCreateConversation = async (userId1: number, userId2: number) => {
  // Check connection status
  const connection = await db.query.followsTable.findFirst({
    where: or(
      and(eq(followsTable.followerId, userId1), eq(followsTable.followingId, userId2), eq(followsTable.status, "accepted")),
      and(eq(followsTable.followerId, userId2), eq(followsTable.followingId, userId1), eq(followsTable.status, "accepted"))
    )
  });

  if (!connection) {
    throw new Error("You must be connected to send a message.");
  }

  // Check if conversation already exists
  const existingConversation = await db.query.conversationsTable.findFirst({
    where: or(
      and(
        eq(conversationsTable.user1Id, userId1),
        eq(conversationsTable.user2Id, userId2)
      ),
      and(
        eq(conversationsTable.user1Id, userId2),
        eq(conversationsTable.user2Id, userId1)
      )
    ),
  });

  if (existingConversation) {
    return existingConversation.id;
  }

  // Create new conversation
  const [newConversation] = await db
    .insert(conversationsTable)
    .values({
      user1Id: userId1,
      user2Id: userId2,
    })
    .returning({ id: conversationsTable.id });

  return newConversation?.id || 0;
};

export const getConversations = async (userId: number) => {
  // 1. Get all accepted connections
  const connections = await db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      name: usersTable.name,
      image: usersTable.image,
      lastActiveAt: usersTable.lastActiveAt,
    })
    .from(usersTable)
    .innerJoin(followsTable, or(
      and(eq(followsTable.followerId, userId), eq(followsTable.followingId, usersTable.id)),
      and(eq(followsTable.followingId, userId), eq(followsTable.followerId, usersTable.id))
    ))
    .where(eq(followsTable.status, "accepted"));

  // Sign user avatar URLs
  for (const user of connections) {
      if (user.image) {
          user.image = await signUrl(user.image);
      }
  }

  // 2. Map connections to conversation data
  const conversations = await Promise.all(
    connections.map(async (user) => {
      // Find existing conversation
      const conversation = await db.query.conversationsTable.findFirst({
        where: or(
          and(eq(conversationsTable.user1Id, userId), eq(conversationsTable.user2Id, user.id)),
          and(eq(conversationsTable.user1Id, user.id), eq(conversationsTable.user2Id, userId))
        ),
        with: {
            messages: {
                orderBy: (messages, { desc }) => [desc(messages.createdAt)],
                limit: 1
            }
        }
      });

      let conversationId = conversation?.id;

      if (!conversationId) {
          const [newConv] = await db.insert(conversationsTable).values({
              user1Id: userId,
              user2Id: user.id
          }).returning({ id: conversationsTable.id });
          conversationId = newConv?.id || 0;
      }

      const lastMessage = conversation?.messages[0];

      return {
        id: conversationId,
        user,
        lastMessage: lastMessage ? {
          id: lastMessage.id,
          content: lastMessage.content,
          createdAt: lastMessage.createdAt,
          senderId: lastMessage.senderId,
          isRead: lastMessage.isRead,
        } : undefined,
        updatedAt: conversation?.updatedAt || new Date(0),
      };
    })
  );

  // 3. Sort by last message time (descending)
  return conversations.sort((a, b) => {
      const timeA = a.lastMessage?.createdAt ? new Date(a.lastMessage.createdAt).getTime() : 0;
      const timeB = b.lastMessage?.createdAt ? new Date(b.lastMessage.createdAt).getTime() : 0;
      return timeB - timeA;
  });
};

export const getMessages = async (conversationId: number, userId: number) => {
  // Verify user is part of this conversation
  const conversation = await db.query.conversationsTable.findFirst({
    where: and(
      eq(conversationsTable.id, conversationId),
      or(
        eq(conversationsTable.user1Id, userId),
        eq(conversationsTable.user2Id, userId)
      )
    ),
  });

  if (!conversation) {
    throw new Error("Conversation not found or access denied");
  }

  const messages = await db
    .select({
      id: messagesTable.id,
      content: messagesTable.content,
      senderId: messagesTable.senderId,
      receiverId: messagesTable.receiverId,
      isRead: messagesTable.isRead,
      createdAt: messagesTable.createdAt,
    })
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, conversationId))
    .orderBy(messagesTable.createdAt);

  return messages;
};

export const sendMessage = async (
  conversationId: number,
  senderId: number,
  receiverId: number,
  content: string
) => {
  const [message] = await db
    .insert(messagesTable)
    .values({
      conversationId,
      senderId,
      receiverId,
      content,
    })
    .returning();

  // Update conversation timestamp
  await db
    .update(conversationsTable)
    .set({ updatedAt: new Date() })
    .where(eq(conversationsTable.id, conversationId));
  
  // Create notification
  await createNotification(
      receiverId,
      senderId,
      "new_message",
      content,
      conversationId
  );

  return message;
};

export const markMessagesAsRead = async (conversationId: number, userId: number) => {
  await db
    .update(messagesTable)
    .set({ isRead: true })
    .where(
      and(
        eq(messagesTable.conversationId, conversationId),
        eq(messagesTable.receiverId, userId),
        eq(messagesTable.isRead, false)
      )
    );
};

export const getUnreadMessageCount = async (userId: number) => {
  const [result] = await db
    .select({
      count: messagesTable.id,
    })
    .from(messagesTable)
    .where(
      and(
        eq(messagesTable.receiverId, userId),
        eq(messagesTable.isRead, false)
      )
    );

  return Number(result?.count || 0);
};

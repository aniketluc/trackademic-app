import { boolean, integer, pgTable, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { usersTable } from "./users";
import { relations } from "drizzle-orm";

export const notificationTypeEnum = pgEnum("notification_type", [
  "connection_request",
  "connection_accepted",
  "new_message",
  "post_like",
  "post_comment",
  "post_verified",
  "post_rejected",
  "new_post_created"
]);

export const notificationsTable = pgTable("notifications", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  recipientId: integer("recipient_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  senderId: integer("sender_id")
    .references(() => usersTable.id, { onDelete: "set null" }),
  type: notificationTypeEnum("type").notNull(),
  referenceId: integer("reference_id"), // ID of related entity (conversationId, postId, etc)
  content: text("content"), // Optional text preview
  isRead: boolean("is_read").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const notificationsRelations = relations(notificationsTable, ({ one }) => ({
  recipient: one(usersTable, {
    fields: [notificationsTable.recipientId],
    references: [usersTable.id],
    relationName: "receivedNotifications",
  }),
  sender: one(usersTable, {
    fields: [notificationsTable.senderId],
    references: [usersTable.id],
    relationName: "sentNotifications",
  }),
}));

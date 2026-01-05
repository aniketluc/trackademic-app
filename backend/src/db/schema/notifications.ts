import { relations } from "drizzle-orm";
import {
  boolean,
  pgEnum,
  pgTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { generateId } from "../../utils/nanoid.js";
import { usersTable } from "./users.js";

export const notificationTypeEnum = pgEnum("notification_type", [
  "connection_request",
  "connection_accepted",
  "new_message",
  "post_like",
  "post_comment",
  "post_verified",
  "post_rejected",
  "new_post_created",
]);

export const notificationsTable = pgTable("notifications", {
  id: varchar("id", { length: 21 })
    .primaryKey()
    .$defaultFn(() => generateId()),
  recipientId: varchar("recipient_id", { length: 21 })
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  senderId: varchar("sender_id", { length: 21 }).references(
    () => usersTable.id,
    { onDelete: "set null" }
  ),
  type: notificationTypeEnum("type").notNull(),
  referenceId: varchar("reference_id", { length: 21 }), // ID of related entity (conversationId, postId, etc)
  content: text("content"), // Optional text preview
  isRead: boolean("is_read").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const notificationsRelations = relations(
  notificationsTable,
  ({ one }) => ({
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
  })
);

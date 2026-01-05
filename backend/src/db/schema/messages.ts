import { relations } from "drizzle-orm";
import {
  boolean,
  pgTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { generateId } from "../../utils/nanoid.js";
import { usersTable } from "./users.js";

export const conversationsTable = pgTable("conversations", {
  id: varchar("id", { length: 21 })
    .primaryKey()
    .$defaultFn(() => generateId()),
  user1Id: varchar("user1_id", { length: 21 })
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  user2Id: varchar("user2_id", { length: 21 })
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const conversationsRelations = relations(
  conversationsTable,
  ({ one, many }) => ({
    user1: one(usersTable, {
      fields: [conversationsTable.user1Id],
      references: [usersTable.id],
      relationName: "user1",
    }),
    user2: one(usersTable, {
      fields: [conversationsTable.user2Id],
      references: [usersTable.id],
      relationName: "user2",
    }),
    messages: many(messagesTable),
  })
);

export const messagesTable = pgTable("messages", {
  id: varchar("id", { length: 21 })
    .primaryKey()
    .$defaultFn(() => generateId()),
  conversationId: varchar("conversation_id", { length: 21 })
    .notNull()
    .references(() => conversationsTable.id, { onDelete: "cascade" }),
  senderId: varchar("sender_id", { length: 21 })
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  receiverId: varchar("receiver_id", { length: 21 })
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  isRead: boolean("is_read").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const messagesRelations = relations(messagesTable, ({ one }) => ({
  conversation: one(conversationsTable, {
    fields: [messagesTable.conversationId],
    references: [conversationsTable.id],
  }),
  sender: one(usersTable, {
    fields: [messagesTable.senderId],
    references: [usersTable.id],
    relationName: "sent_messages",
  }),
  receiver: one(usersTable, {
    fields: [messagesTable.receiverId],
    references: [usersTable.id],
    relationName: "received_messages",
  }),
}));

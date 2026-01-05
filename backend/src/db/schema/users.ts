import { relations } from "drizzle-orm";
import {
  boolean,
  pgTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { generateId } from "../../utils/nanoid.js";
import { followsTable } from "./follows.js";
import { conversationsTable, messagesTable } from "./messages.js";
import { postsTable } from "./posts.js";
import { userLinksTable } from "./user-links.js";

export const usersTable = pgTable("users", {
  id: varchar("id", { length: 21 })
    .primaryKey()
    .$defaultFn(() => generateId()),
  username: varchar("username", { length: 255 }).unique().notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: varchar("role", { length: 20 })
    .$type<"user" | "admin" | "faculty">()
    .notNull()
    .default("user"),
  headline: text("headline"),
  department: varchar("department", { length: 255 }),
  bio: text("bio"),
  isEmailVerified: boolean("is_email_verified").default(false).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  isDeleted: boolean("is_deleted").default(false).notNull(),
  location: varchar("location", { length: 255 }),
  image: text("image"),
  lastActiveAt: timestamp("last_active_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const usersRelations = relations(usersTable, ({ many }) => ({
  posts: many(postsTable),
  links: many(userLinksTable),
  followers: many(followsTable, { relationName: "followers" }),
  following: many(followsTable, { relationName: "following" }),
  sentMessages: many(messagesTable, { relationName: "sent_messages" }),
  receivedMessages: many(messagesTable, { relationName: "received_messages" }),
  conversationsAsUser1: many(conversationsTable, { relationName: "user1" }),
  conversationsAsUser2: many(conversationsTable, { relationName: "user2" }),
}));

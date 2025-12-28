// src/db/schema/post-likes.ts
import { integer, pgTable, timestamp } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { postsTable } from "./posts";
import { usersTable } from "./users";

export const postLikesTable = pgTable("post_likes", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),

  postId: integer("post_id")
    .references(() => postsTable.id)
    .notNull(),

  userId: integer("user_id")
    .references(() => usersTable.id)
    .notNull(),

  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const postLikesRelations = relations(postLikesTable, ({ one }) => ({
  post: one(postsTable, {
    fields: [postLikesTable.postId],
    references: [postsTable.id],
  }),
  user: one(usersTable, {
    fields: [postLikesTable.userId],
    references: [usersTable.id],
  }),
}));

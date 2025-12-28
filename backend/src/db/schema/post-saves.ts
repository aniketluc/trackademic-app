import { integer, pgTable, timestamp } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { postsTable } from "./posts";
import { usersTable } from "./users";

export const postSavesTable = pgTable("post_saves", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),

  postId: integer("post_id")
    .references(() => postsTable.id)
    .notNull(),

  userId: integer("user_id")
    .references(() => usersTable.id)
    .notNull(),

  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const postSavesRelations = relations(postSavesTable, ({ one }) => ({
  post: one(postsTable, {
    fields: [postSavesTable.postId],
    references: [postsTable.id],
  }),
  user: one(usersTable, {
    fields: [postSavesTable.userId],
    references: [usersTable.id],
  }),
}));

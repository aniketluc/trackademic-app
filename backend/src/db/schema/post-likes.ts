// src/db/schema/post-likes.ts
import { relations } from "drizzle-orm";
import { pgTable, timestamp, varchar } from "drizzle-orm/pg-core";
import { generateId } from "../../utils/nanoid.js";
import { postsTable } from "./posts.js";
import { usersTable } from "./users.js";

export const postLikesTable = pgTable("post_likes", {
  id: varchar("id", { length: 21 })
    .primaryKey()
    .$defaultFn(() => generateId()),

  postId: varchar("post_id", { length: 21 })
    .references(() => postsTable.id, { onDelete: "cascade" })
    .notNull(),

  userId: varchar("user_id", { length: 21 })
    .references(() => usersTable.id, { onDelete: "cascade" })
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

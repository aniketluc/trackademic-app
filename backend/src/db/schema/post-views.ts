import { integer, pgTable, timestamp, varchar } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { postsTable } from "./posts";
import { usersTable } from "./users";

export const postViewsTable = pgTable("post_views", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),

  postId: integer("post_id")
    .references(() => postsTable.id)
    .notNull(),

  userId: integer("user_id").references(() => usersTable.id),

  ipAddress: varchar("ip_address", { length: 64 }),

  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const postViewsRelations = relations(postViewsTable, ({ one }) => ({
  post: one(postsTable, {
    fields: [postViewsTable.postId],
    references: [postsTable.id],
  }),
  user: one(usersTable, {
    fields: [postViewsTable.userId],
    references: [usersTable.id],
  }),
}));

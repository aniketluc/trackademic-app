import { relations } from "drizzle-orm";
import { pgTable, timestamp, varchar } from "drizzle-orm/pg-core";
import { generateId } from "../../utils/nanoid.js";
import { postsTable } from "./posts.js";
import { usersTable } from "./users.js";

export const postViewsTable = pgTable("post_views", {
  id: varchar("id", { length: 21 })
    .primaryKey()
    .$defaultFn(() => generateId()),

  postId: varchar("post_id", { length: 21 })
    .references(() => postsTable.id, { onDelete: "cascade" })
    .notNull(),

  userId: varchar("user_id", { length: 21 }).references(() => usersTable.id, { onDelete: "cascade" }),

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

import { relations } from "drizzle-orm";
import { pgTable, timestamp, varchar } from "drizzle-orm/pg-core";
import { generateId } from "../../utils/nanoid.js";
import { postsTable } from "./posts.js";
import { usersTable } from "./users.js";

export const postSavesTable = pgTable("post_saves", {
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

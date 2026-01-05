import { relations } from "drizzle-orm";
import { pgTable, text, varchar } from "drizzle-orm/pg-core";
import { generateId } from "../../utils/nanoid.js";
import { usersTable } from "./users.js";

export const userLinksTable = pgTable("user_links", {
  id: varchar("id", { length: 21 })
    .primaryKey()
    .$defaultFn(() => generateId()),
  userId: varchar("user_id", { length: 21 })
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  type: varchar("type", { length: 50 }).notNull(), // e.g., 'linkedin', 'twitter', 'github', 'personal'
  url: text("url").notNull(),
});

export const userLinksRelations = relations(userLinksTable, ({ one }) => ({
  user: one(usersTable, {
    fields: [userLinksTable.userId],
    references: [usersTable.id],
  }),
}));

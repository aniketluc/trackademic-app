import {
  integer,
  pgTable,
  serial,
  text,
  varchar,
} from "drizzle-orm/pg-core";
import { usersTable } from "./users";
import { relations } from "drizzle-orm";

export const userLinksTable = pgTable("user_links", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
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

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

export const eventsTable = pgTable("events", {
  id: varchar("id", { length: 21 })
    .primaryKey()
    .$defaultFn(() => generateId()),

  organizerId: varchar("organizer_id", { length: 21 })
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),

  title: varchar("title", { length: 255 }).notNull(),
  description: text("description").notNull(),
  location: varchar("location", { length: 255 }).notNull(),
  eventDate: timestamp("event_date").notNull(),

  image: text("image"),
  isDeleted: boolean("is_deleted").default(false).notNull(),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const eventsRelations = relations(eventsTable, ({ one }) => ({
  organizer: one(usersTable, {
    fields: [eventsTable.organizerId],
    references: [usersTable.id],
  }),
}));

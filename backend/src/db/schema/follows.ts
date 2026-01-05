import { relations } from "drizzle-orm";
import {
  pgTable,
  primaryKey,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { usersTable } from "./users.js";

export const followsTable = pgTable(
  "follows",
  {
    followerId: varchar("follower_id", { length: 21 })
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    followingId: varchar("following_id", { length: 21 })
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    status: text("status", { enum: ["pending", "accepted"] })
      .notNull()
      .default("pending"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.followerId, t.followingId] }),
  })
);

export const followsRelations = relations(followsTable, ({ one }) => ({
  follower: one(usersTable, {
    fields: [followsTable.followerId],
    references: [usersTable.id],
    relationName: "following",
  }),
  following: one(usersTable, {
    fields: [followsTable.followingId],
    references: [usersTable.id],
    relationName: "followers",
  }),
}));

import {
  boolean,
  integer,
  pgTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { usersTable } from "./users";

export const postsTable = pgTable("posts", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),

  authorId: integer("author_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),

  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),

  type: varchar("type", { length: 50 })
    .$type<"research" | "achievement">()
    .notNull(),

  visibility: varchar("visibility", { length: 20 })
    .$type<"public" | "private">()
    .default("private")
    .notNull(),

  verificationStatus: varchar("verification_status", { length: 20 })
    .$type<"pending" | "verified" | "rejected">()
    .default("pending")
    .notNull(),

  verifiedBy: varchar("verified_by", { length: 20 }).$type<
    "admin" | "ai" | null
  >(),

  isDeleted: boolean("is_deleted").notNull().default(false),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

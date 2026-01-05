import { relations } from "drizzle-orm";
import {
  boolean,
  pgTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { generateId } from "../../utils/nanoid.js";
import { postFilesTable } from "./post-files.js";
import { postInsightsTable } from "./post-insights.js";
import { postLikesTable } from "./post-likes.js";
import { postSavesTable } from "./post-saves.js";
import { postViewsTable } from "./post-views.js";
import { usersTable } from "./users.js";

export const postsTable = pgTable("posts", {
  id: varchar("id", { length: 21 })
    .primaryKey()
    .$defaultFn(() => generateId()),

  authorId: varchar("author_id", { length: 21 })
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),

  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),

  discipline: varchar("discipline", { length: 50 }),
  category: varchar("category", { length: 50 }),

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

  verifiedBy: varchar("verified_by", { length: 255 }), // admin username or id
  verifiedAt: timestamp("verified_at"),
  rejectionReason: text("rejection_reason"),
  isDeleted: boolean("is_deleted").default(false).notNull(),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const postsRelations = relations(postsTable, ({ one, many }) => ({
  author: one(usersTable, {
    fields: [postsTable.authorId],
    references: [usersTable.id],
  }),
  files: many(postFilesTable),
  likes: many(postLikesTable),
  saves: many(postSavesTable),
  views: many(postViewsTable),
  insights: one(postInsightsTable),
}));

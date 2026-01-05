import { relations } from "drizzle-orm";
import {
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { generateId } from "../../utils/nanoid.js";
import { postsTable } from "./posts.js";

export const postInsightsTable = pgTable("post_insights", {
  id: varchar("id", { length: 21 })
    .primaryKey()
    .$defaultFn(() => generateId()),
  postId: varchar("post_id", { length: 21 })
    .notNull()
    .references(() => postsTable.id, { onDelete: "cascade" })
    .unique(), // Each post should have only one insight record
  summary: text("summary"),
  insights: jsonb("insights"), // For storing structured data like key points
  identifiers: jsonb("identifiers"), // For storing DOI, ISSN, ISBN
  trustScore: integer("trust_score").default(0),
  status: text("status", { enum: ["pending", "completed", "failed"] }).default(
    "pending"
  ),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const postInsightsRelations = relations(
  postInsightsTable,
  ({ one }) => ({
    post: one(postsTable, {
      fields: [postInsightsTable.postId],
      references: [postsTable.id],
    }),
  })
);

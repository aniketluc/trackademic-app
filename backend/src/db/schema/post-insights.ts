import {
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { postsTable } from "./posts";
import { relations } from "drizzle-orm";

export const postInsightsTable = pgTable("post_insights", {
  id: serial("id").primaryKey(),
  postId: integer("post_id")
    .notNull()
    .references(() => postsTable.id, { onDelete: "cascade" })
    .unique(), // Each post should have only one insight record
  summary: text("summary"),
  insights: jsonb("insights"), // For storing structured data like key points
  identifiers: jsonb("identifiers"), // For storing DOI, ISSN, ISBN
  trustScore: integer("trust_score").default(0),
  status: text("status", { enum: ["pending", "completed", "failed"] }).default("pending"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const postInsightsRelations = relations(postInsightsTable, ({ one }) => ({
  post: one(postsTable, {
    fields: [postInsightsTable.postId],
    references: [postsTable.id],
  }),
}));

import { integer, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { postsTable } from "./posts";

export const postFilesTable = pgTable("post_files", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),

  postId: integer("post_id")
    .notNull()
    .references(() => postsTable.id, { onDelete: "cascade" }),

  fileUrl: text("file_url").notNull(),
  fileType: varchar("file_type", { length: 50 })
    .$type<"pdf" | "docx" | "image">()
    .notNull(),

  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const postFilesRelations = relations(postFilesTable, ({ one }) => ({
  post: one(postsTable, {
    fields: [postFilesTable.postId],
    references: [postsTable.id],
  }),
}));

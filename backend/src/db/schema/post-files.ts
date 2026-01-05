import { relations } from "drizzle-orm";
import { pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { generateId } from "../../utils/nanoid.js";
import { postsTable } from "./posts.js";

export const postFilesTable = pgTable("post_files", {
  id: varchar("id", { length: 21 })
    .primaryKey()
    .$defaultFn(() => generateId()),

  postId: varchar("post_id", { length: 21 })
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

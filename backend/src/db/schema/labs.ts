import { relations } from "drizzle-orm";
import {
  pgTable,
  text,
  timestamp,
  varchar,
  boolean,
  primaryKey,
} from "drizzle-orm/pg-core";
import { generateId } from "../../utils/nanoid.js";
import { usersTable } from "./users.js";

export const labsTable = pgTable("labs", {
  id: varchar("id", { length: 21 })
    .primaryKey()
    .$defaultFn(() => generateId()),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  department: varchar("department", { length: 255 }),
  creatorId: varchar("creator_id", { length: 21 })
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  isPrivate: boolean("is_private").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const labMembersTable = pgTable(
  "lab_members",
  {
    labId: varchar("lab_id", { length: 21 })
      .notNull()
      .references(() => labsTable.id, { onDelete: "cascade" }),
    userId: varchar("user_id", { length: 21 })
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    role: varchar("role", { length: 20 })
      .$type<"admin" | "member" | "viewer">()
      .default("member")
      .notNull(),
    joinedAt: timestamp("joined_at").defaultNow().notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.labId, table.userId] }),
  })
);

export const labFilesTable = pgTable("lab_files", {
  id: varchar("id", { length: 21 })
    .primaryKey()
    .$defaultFn(() => generateId()),
  labId: varchar("lab_id", { length: 21 })
    .notNull()
    .references(() => labsTable.id, { onDelete: "cascade" }),
  uploaderId: varchar("uploader_id", { length: 21 })
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  fileName: varchar("file_name", { length: 255 }).notNull(),
  fileUrl: text("file_url").notNull(),
  fileType: varchar("file_type", { length: 50 }).notNull(),
  fileSize: varchar("file_size", { length: 50 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const labsRelations = relations(labsTable, ({ one, many }) => ({
  creator: one(usersTable, {
    fields: [labsTable.creatorId],
    references: [usersTable.id],
  }),
  members: many(labMembersTable),
  files: many(labFilesTable),
}));

export const labMembersRelations = relations(labMembersTable, ({ one }) => ({
  lab: one(labsTable, {
    fields: [labMembersTable.labId],
    references: [labsTable.id],
  }),
  user: one(usersTable, {
    fields: [labMembersTable.userId],
    references: [usersTable.id],
  }),
}));

export const labFilesRelations = relations(labFilesTable, ({ one }) => ({
  lab: one(labsTable, {
    fields: [labFilesTable.labId],
    references: [labsTable.id],
  }),
  uploader: one(usersTable, {
    fields: [labFilesTable.uploaderId],
    references: [usersTable.id],
  }),
}));

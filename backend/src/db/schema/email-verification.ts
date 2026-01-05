import { pgTable, timestamp, varchar } from "drizzle-orm/pg-core";
import { generateId } from "../../utils/nanoid.js";
import { usersTable } from "./users.js";

export const emailVerificationTokensTable = pgTable(
  "email_verification_tokens",
  {
    id: varchar("id", { length: 21 })
      .primaryKey()
      .$defaultFn(() => generateId()),

    userId: varchar("user_id", { length: 21 })
      .references(() => usersTable.id, { onDelete: "cascade" })
      .notNull(),

    tokenHash: varchar("token_hash", { length: 255 }).notNull(),

    expiresAt: timestamp("expires_at").notNull(),

    createdAt: timestamp("created_at").defaultNow().notNull(),
  }
);

import { and, desc, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { postsTable } from "../../db/schema/posts.js";
import { usersTable } from "../../db/schema/users.js";

export const getExplorePosts = async (page: number, limit: number) => {
  const offset = (page - 1) * limit;

  return db
    .select({
      id: postsTable.id,
      title: postsTable.title,
      description: postsTable.description,
      type: postsTable.type,
      createdAt: postsTable.createdAt,

      author: {
        id: usersTable.id,
        username: usersTable.username,
        name: usersTable.name,
      },
    })
    .from(postsTable)
    .innerJoin(usersTable, eq(postsTable.authorId, usersTable.id))
    .where(
      and(
        eq(postsTable.visibility, "public"),
        eq(postsTable.verificationStatus, "verified"),
        eq(postsTable.isDeleted, false),
        eq(usersTable.isActive, true)
      )
    )
    .orderBy(desc(postsTable.createdAt))
    .limit(limit)
    .offset(offset);
};

import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { postLikesTable } from "../../db/schema/post-likes.js";
import { postSavesTable } from "../../db/schema/post-saves.js";
import { postViewsTable } from "../../db/schema/post-veiws.js";
import { postsTable } from "../../db/schema/posts.js";
import { usersTable } from "../../db/schema/users.js";

export const getExplorePosts = async (page: number, limit: number) => {
  const offset = (page - 1) * limit;

  return (
    db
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

        stats: {
          likes: sql<number>`COUNT(DISTINCT ${postLikesTable.id})`,
          views: sql<number>`COUNT(DISTINCT ${postViewsTable.id})`,
          saves: sql<number>`COUNT(DISTINCT ${postSavesTable.id})`,
        },
      })
      .from(postsTable)
      .innerJoin(usersTable, eq(postsTable.authorId, usersTable.id))

      // LEFT JOIN analytics
      .leftJoin(postLikesTable, eq(postLikesTable.postId, postsTable.id))
      .leftJoin(postViewsTable, eq(postViewsTable.postId, postsTable.id))
      .leftJoin(postSavesTable, eq(postSavesTable.postId, postsTable.id))

      .where(
        and(
          eq(postsTable.visibility, "public"),
          eq(postsTable.verificationStatus, "verified"),
          eq(postsTable.isDeleted, false),
          eq(usersTable.isActive, true)
        )
      )

      .groupBy(postsTable.id, usersTable.id)

      .orderBy(desc(postsTable.createdAt))
      .limit(limit)
      .offset(offset)
  );
};

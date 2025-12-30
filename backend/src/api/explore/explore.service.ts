import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { postLikesTable } from "../../db/schema/post-likes.js";
import { postSavesTable } from "../../db/schema/post-saves.js";
import { postViewsTable } from "../../db/schema/post-views.js";
import { postsTable } from "../../db/schema/posts.js";
import { usersTable } from "../../db/schema/users.js";
import { followsTable } from "../../db/schema/follows.js";
import { signUrl } from "../../utils/s3.js";

export const getExplorePosts = async (
  page: number,
  limit: number,
  userId?: number
) => {
  const offset = (page - 1) * limit;

  const posts = await db
    .select({
      id: postsTable.id,
      title: postsTable.title,
      description: postsTable.description,
      type: postsTable.type,
      visibility: postsTable.visibility,
      verificationStatus: postsTable.verificationStatus,
      createdAt: postsTable.createdAt,

      author: {
        id: usersTable.id,
        username: usersTable.username,
        name: usersTable.name,
        image: usersTable.image,
        connections: sql<number>`(SELECT COUNT(*) FROM ${followsTable} f WHERE (f.follower_id = ${usersTable.id} OR f.following_id = ${usersTable.id}) AND f.status = 'accepted')`,
        isConnected: userId
          ? sql<boolean>`EXISTS (
              SELECT 1 FROM ${followsTable} f 
              WHERE (
                (f.follower_id = ${userId} AND f.following_id = ${usersTable.id}) 
                OR 
                (f.follower_id = ${usersTable.id} AND f.following_id = ${userId})
              ) 
              AND f.status = 'accepted'
            )`
          : sql<boolean>`false`,
      },

      stats: {
        likes: sql<number>`COUNT(DISTINCT ${postLikesTable.id})`,
        views: sql<number>`COUNT(DISTINCT ${postViewsTable.id})`,
        saves: sql<number>`COUNT(DISTINCT ${postSavesTable.id})`,
      },
      isLiked: userId
        ? sql<boolean>`EXISTS (SELECT 1 FROM ${postLikesTable} pl WHERE pl.post_id = ${postsTable.id} AND pl.user_id = ${userId})`
        : sql<boolean>`false`,
      isSaved: userId
        ? sql<boolean>`EXISTS (SELECT 1 FROM ${postSavesTable} ps WHERE ps.post_id = ${postsTable.id} AND ps.user_id = ${userId})`
        : sql<boolean>`false`,
    })
    .from(postsTable)
    .innerJoin(usersTable, eq(postsTable.authorId, usersTable.id))

    // LEFT JOIN analytics
    .leftJoin(postLikesTable, eq(postLikesTable.postId, postsTable.id))
    .leftJoin(postViewsTable, eq(postViewsTable.postId, postsTable.id))
    .leftJoin(postSavesTable, eq(postSavesTable.postId, postsTable.id))

    .where(
      and(
        eq(postsTable.isDeleted, false),
        eq(usersTable.isActive, true),
        // Show if public OR if it belongs to the current user
        userId
          ? sql`(${postsTable.visibility} = 'public' OR ${postsTable.authorId} = ${userId})`
          : eq(postsTable.visibility, "public")
      )
    )

    .groupBy(postsTable.id, usersTable.id)

    .orderBy(desc(postsTable.createdAt))
    .limit(limit)
    .offset(offset);

  // Sign URLs and cast stats
  await Promise.all(
    posts.map(async (post) => {
      if (post.author && post.author.image) {
        post.author.image = (await signUrl(post.author.image)) || post.author.image;
      }
      // Ensure stats are numbers
      if (post.stats) {
        post.stats.likes = Number(post.stats.likes || 0);
        post.stats.views = Number(post.stats.views || 0);
        post.stats.saves = Number(post.stats.saves || 0);
      }
    })
  );

  return posts;
};

export const getTrendingPost = async () => {
  const result = await db
    .select({
      id: postsTable.id,
      title: postsTable.title,
      description: postsTable.description,
      type: postsTable.type,
      visibility: postsTable.visibility,
      createdAt: postsTable.createdAt,

      author: {
        id: usersTable.id,
        username: usersTable.username,
        name: usersTable.name,
        image: usersTable.image,
        connections: sql<number>`(SELECT COUNT(*) FROM ${followsTable} f WHERE (f.follower_id = ${usersTable.id} OR f.following_id = ${usersTable.id}) AND f.status = 'accepted')`,
      },

      stats: {
        likes: sql<number>`COUNT(DISTINCT ${postLikesTable.id})`,
        views: sql<number>`COUNT(DISTINCT ${postViewsTable.id})`,
        saves: sql<number>`COUNT(DISTINCT ${postSavesTable.id})`,
      },
      interactions: sql<number>`
        COUNT(DISTINCT ${postLikesTable.id}) + 
        COUNT(DISTINCT ${postViewsTable.id}) + 
        COUNT(DISTINCT ${postSavesTable.id})
      `,
    })
    .from(postsTable)
    .innerJoin(usersTable, eq(postsTable.authorId, usersTable.id))
    .leftJoin(postLikesTable, eq(postLikesTable.postId, postsTable.id))
    .leftJoin(postViewsTable, eq(postViewsTable.postId, postsTable.id))
    .leftJoin(postSavesTable, eq(postSavesTable.postId, postsTable.id))
    .where(
      and(eq(postsTable.isDeleted, false), eq(postsTable.visibility, "public"))
    )
    .groupBy(postsTable.id, usersTable.id)
    .orderBy(
      desc(
        sql`COUNT(DISTINCT ${postLikesTable.id}) + COUNT(DISTINCT ${postViewsTable.id}) + COUNT(DISTINCT ${postSavesTable.id})`
      )
    )
    .limit(1);

  const post = result[0];

  if (post && post.author && post.author.image) {
    post.author.image = (await signUrl(post.author.image)) || post.author.image;
  }

  return post || null;
};

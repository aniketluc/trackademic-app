import { and, desc, eq, sql, or } from "drizzle-orm";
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
  userId?: string,
  discipline?: string,
  category?: string,
  type?: string
) => {
  const offset = (page - 1) * limit;

  const whereClause = and(
    eq(postsTable.isDeleted, false),
    eq(usersTable.isActive, true),
    eq(usersTable.isDeleted, false),
    discipline ? eq(postsTable.discipline, discipline) : undefined,
    category ? eq(postsTable.category, category) : undefined,
    type ? eq(postsTable.type, type as any) : undefined,
    // Show if public OR if it belongs to the current user
    userId
      ? or(
          eq(postsTable.visibility, 'public'),
          eq(postsTable.authorId, userId)
        )
      : eq(postsTable.visibility, "public")
  );

  // 1. Get total count
  const [countResult] = await db
    .select({ count: sql<number>`count(*)` })
    .from(postsTable)
    .innerJoin(usersTable, eq(postsTable.authorId, usersTable.id))
    .where(whereClause);

  const totalPosts = Number(countResult?.count || 0);
  const totalPages = Math.ceil(totalPosts / limit);

  // 2. Fetch posts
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

    .where(whereClause)

    .groupBy(postsTable.id, usersTable.id)

    .orderBy(
      desc(sql`CASE WHEN ${postsTable.verificationStatus} = 'verified' THEN 1 ELSE 0 END`),
      desc(postsTable.createdAt)
    )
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

  return {
    data: posts,
    meta: {
      currentPage: page,
      totalPages,
      totalPosts,
    },
  };
};

export const getCollaboratorSuggestions = async (userId: string) => {
    // 1. Get current user's discipline
    const user = await db.query.usersTable.findFirst({
        where: eq(usersTable.id, userId),
        columns: { department: true }
    });

    const userDept = user?.department;

    // 2. Find users who are NOT the current user and NOT already connected
    // Rank them by department matching first, then by creation date
    const suggestions = await db.select({
        id: usersTable.id,
        username: usersTable.username,
        name: usersTable.name,
        image: usersTable.image,
        department: usersTable.department,
        headline: usersTable.headline,
        connections: sql<number>`(SELECT COUNT(*) FROM ${followsTable} f WHERE (f.follower_id = ${usersTable.id} OR f.following_id = ${usersTable.id}) AND f.status = 'accepted')`,
        deptMatch: userDept ? sql<number>`CASE WHEN ${usersTable.department} = ${userDept} THEN 1 ELSE 0 END` : sql<number>`0`
    })
    .from(usersTable)
    .where(
        and(
            eq(usersTable.isActive, true),
            eq(usersTable.isDeleted, false),
            sql`${usersTable.id} != ${userId}`,
            // Not already connected/pending
            sql`NOT EXISTS (
                SELECT 1 FROM ${followsTable} f 
                WHERE (
                    (f.follower_id = ${userId} AND f.following_id = ${usersTable.id}) 
                    OR 
                    (f.follower_id = ${usersTable.id} AND f.following_id = ${userId})
                )
            )`
        )
    )
    .orderBy(
        desc(userDept ? sql`CASE WHEN ${usersTable.department} = ${userDept} THEN 1 ELSE 0 END` : sql`0`), 
        desc(usersTable.createdAt)
    )
    .limit(5);

    // Sign URLs
    await Promise.all(
        suggestions.map(async (s) => {
            if (s.image) {
                s.image = (await signUrl(s.image)) || s.image;
            }
        })
    );

    return suggestions;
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
      and(
        eq(postsTable.isDeleted, false),
        eq(postsTable.visibility, "public"),
        eq(usersTable.isDeleted, false)
      )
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

export const getExploreStats = async (discipline?: string) => {
  const whereClause = and(
    eq(postsTable.isDeleted, false),
    eq(postsTable.visibility, "public"),
    eq(usersTable.isDeleted, false),
    discipline ? eq(postsTable.discipline, discipline) : undefined
  );

  const typeCounts = await db
    .select({
      type: postsTable.type,
      count: sql<number>`count(*)`,
    })
    .from(postsTable)
    .innerJoin(usersTable, eq(postsTable.authorId, usersTable.id))
    .where(whereClause)
    .groupBy(postsTable.type);

  const totalResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(postsTable)
    .innerJoin(usersTable, eq(postsTable.authorId, usersTable.id))
    .where(whereClause);
  
  const total = Number(totalResult[0]?.count || 0);

  // Convert array to object
  const stats: Record<string, number> = { total, research: 0, achievement: 0 };
  typeCounts.forEach((item) => {
    if (item.type === "research" || item.type === "achievement") {
      stats[item.type] = Number(item.count);
    }
  });

  return stats;
};
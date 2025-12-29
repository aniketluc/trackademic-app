import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { postsTable } from "../../db/schema/posts.js";
import { usersTable } from "../../db/schema/users.js";
import { followsTable } from "../../db/schema/follows.js";
import { postLikesTable } from "../../db/schema/post-likes.js";
import { postSavesTable } from "../../db/schema/post-saves.js";
import { postViewsTable } from "../../db/schema/post-views.js";
import { signUrl } from "../../utils/s3.js";

// Helper to fetch posts with stats
const fetchPostsWithStats = async (userId: number, currentUserId?: number, onlyPublic = false) => {
  const whereClause = onlyPublic
    ? and(
        eq(postsTable.authorId, userId),
        eq(postsTable.visibility, "public"),
        eq(postsTable.isDeleted, false)
      )
    : and(eq(postsTable.authorId, userId), eq(postsTable.isDeleted, false));

  const posts = await db
    .select({
      id: postsTable.id,
      title: postsTable.title,
      description: postsTable.description,
      type: postsTable.type,
      visibility: postsTable.visibility,
      verificationStatus: postsTable.verificationStatus,
      createdAt: postsTable.createdAt,
      authorId: postsTable.authorId,
      stats: {
        likes: sql<number>`COUNT(DISTINCT ${postLikesTable.id})`,
        views: sql<number>`COUNT(DISTINCT ${postViewsTable.id})`,
        saves: sql<number>`COUNT(DISTINCT ${postSavesTable.id})`,
      },
      isLiked: currentUserId
        ? sql<boolean>`EXISTS (SELECT 1 FROM ${postLikesTable} pl WHERE pl.post_id = ${postsTable.id} AND pl.user_id = ${currentUserId})`
        : sql<boolean>`false`,
      isSaved: currentUserId
        ? sql<boolean>`EXISTS (SELECT 1 FROM ${postSavesTable} ps WHERE ps.post_id = ${postsTable.id} AND ps.user_id = ${currentUserId})`
        : sql<boolean>`false`,
    })
    .from(postsTable)
    .leftJoin(postLikesTable, eq(postLikesTable.postId, postsTable.id))
    .leftJoin(postViewsTable, eq(postViewsTable.postId, postsTable.id))
    .leftJoin(postSavesTable, eq(postSavesTable.postId, postsTable.id))
    .where(whereClause)
    .groupBy(postsTable.id)
    .orderBy(desc(postsTable.createdAt));

  return posts.map(post => ({
    ...post,
    stats: {
      likes: Number(post.stats.likes),
      views: Number(post.stats.views),
      saves: Number(post.stats.saves),
    }
  }));
};

const getUserActivities = async (userId: number) => {
  // Fetch Liked Posts
  const likedPosts = await db
    .select({
      type: sql<string>`'liked'`,
      createdAt: postLikesTable.createdAt,
      postId: postsTable.id,
      postTitle: postsTable.title,
      postDescription: postsTable.description,
      postType: postsTable.type,
      authorUsername: usersTable.username,
      authorName: usersTable.name,
      authorImage: usersTable.image
    })
    .from(postLikesTable)
    .innerJoin(postsTable, eq(postLikesTable.postId, postsTable.id))
    .innerJoin(usersTable, eq(postsTable.authorId, usersTable.id))
    .where(eq(postLikesTable.userId, userId));

  // Fetch Saved Posts
  const savedPosts = await db
    .select({
      type: sql<string>`'saved'`,
      createdAt: postSavesTable.createdAt,
      postId: postsTable.id,
      postTitle: postsTable.title,
      postDescription: postsTable.description,
      postType: postsTable.type,
      authorUsername: usersTable.username,
      authorName: usersTable.name,
      authorImage: usersTable.image
    })
    .from(postSavesTable)
    .innerJoin(postsTable, eq(postSavesTable.postId, postsTable.id))
    .innerJoin(usersTable, eq(postsTable.authorId, usersTable.id))
    .where(eq(postSavesTable.userId, userId));

  // Combine, transform and sort
  const activities = [...likedPosts, ...savedPosts].map(row => ({
    type: row.type,
    createdAt: row.createdAt,
    post: {
      id: row.postId,
      title: row.postTitle,
      description: row.postDescription,
      type: row.postType,
      author: {
        username: row.authorUsername,
        name: row.authorName,
        image: row.authorImage
      }
    }
  })).sort(
    (a, b) => new Date(b.createdAt as any).getTime() - new Date(a.createdAt as any).getTime()
  );
  
  // Sign images
  await Promise.all(activities.map(async (act) => {
      if (act.post.author.image) {
          act.post.author.image = await signUrl(act.post.author.image) || act.post.author.image;
      }
  }));

  return activities;
}

export const getMyProfile = async (userId: number) => {
  const [userWithFollowers] = await db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      name: usersTable.name,
      email: usersTable.email,
      image: usersTable.image,
      createdAt: usersTable.createdAt,
      location: usersTable.location,
      lastActiveAt: usersTable.lastActiveAt,
      connections: sql<number>`(SELECT COUNT(*) FROM ${followsTable} f WHERE f.following_id = ${usersTable.id})`,
    })
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);

  if (!userWithFollowers) throw new Error("User not found");

  if (userWithFollowers.image) {
    userWithFollowers.image = await signUrl(userWithFollowers.image);
  }

  const posts = await fetchPostsWithStats(userId, userId, false);
  const activities = await getUserActivities(userId);

  const stats = {
    totalPosts: posts.length,
    publicPosts: posts.filter((p) => p.visibility === "public").length,
    verifiedPosts: posts.filter((p) => p.verificationStatus === "verified")
      .length,
  };

  return {
    user: userWithFollowers,
    stats,
    posts,
    activities
  };
};

export const getPublicProfile = async (username: string, currentUserId?: number) => {
  const [userWithFollowers] = await db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      name: usersTable.name,
      image: usersTable.image,
      createdAt: usersTable.createdAt,
      isEmailVerified: usersTable.isEmailVerified,
      role: usersTable.role,
      location: usersTable.location,
      lastActiveAt: usersTable.lastActiveAt,
      connections: sql<number>`(SELECT COUNT(*) FROM ${followsTable} f WHERE f.following_id = ${usersTable.id})`,
    })
    .from(usersTable)
    .where(eq(usersTable.username, username))
    .limit(1);

  if (!userWithFollowers) throw new Error("User not found");

  if (userWithFollowers.image) {
    userWithFollowers.image = await signUrl(userWithFollowers.image);
  }

  const posts = await fetchPostsWithStats(userWithFollowers.id, currentUserId, true);

  return {
    user: userWithFollowers,
    posts,
  };
};

export const updateProfileImage = async (userId: number, imageUrl: string) => {
  const [updated] = await db
    .update(usersTable)
    .set({ image: imageUrl })
    .where(eq(usersTable.id, userId))
    .returning();
  
  if (updated && updated.image) {
    updated.image = await signUrl(updated.image);
  }

  return updated;
};

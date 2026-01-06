import { and, desc, eq, sql, or } from "drizzle-orm";
import { db } from "../../db/index.js";
import { postsTable } from "../../db/schema/posts.js";
import { usersTable } from "../../db/schema/users.js";
import { followsTable } from "../../db/schema/follows.js";
import { postLikesTable } from "../../db/schema/post-likes.js";
import { postSavesTable } from "../../db/schema/post-saves.js";
import { postViewsTable } from "../../db/schema/post-views.js";
import { userLinksTable } from "../../db/schema/user-links.js";
import { signUrl, deleteFileFromS3 } from "../../utils/s3.js";

// Helper to calculate profile stats efficiently
const getProfileStats = async (userId: string, onlyPublic = false) => {
  const whereClause = onlyPublic
    ? and(
        eq(postsTable.authorId, userId),
        eq(postsTable.visibility, "public"),
        eq(postsTable.isDeleted, false)
      )
    : and(eq(postsTable.authorId, userId), eq(postsTable.isDeleted, false));

  const [stats] = await db
    .select({
      totalPosts: sql<number>`count(distinct ${postsTable.id})`,
      publicPosts: sql<number>`count(case when ${postsTable.visibility} = 'public' then 1 end)`,
      verifiedPosts: sql<number>`count(case when ${postsTable.verificationStatus} = 'verified' then 1 end)`,
      totalLikes: sql<number>`count(distinct ${postLikesTable.id})`,
      totalSaves: sql<number>`count(distinct ${postSavesTable.id})`,
      totalViews: sql<number>`count(distinct ${postViewsTable.id})`,
    })
    .from(postsTable)
    .leftJoin(postLikesTable, eq(postLikesTable.postId, postsTable.id))
    .leftJoin(postSavesTable, eq(postSavesTable.postId, postsTable.id))
    .leftJoin(postViewsTable, eq(postViewsTable.postId, postsTable.id))
    .where(whereClause);

  const totalLikes = Number(stats?.totalLikes || 0);
  const totalSaves = Number(stats?.totalSaves || 0);
  const totalViews = Number(stats?.totalViews || 0);
  const verifiedCount = Number(stats?.verifiedPosts || 0);

  const impactScore = (totalLikes * 10) + (totalSaves * 20) + (totalViews * 1) + (verifiedCount * 50);

  return {
    totalPosts: Number(stats?.totalPosts || 0),
    publicPosts: Number(stats?.publicPosts || 0),
    verifiedPosts: verifiedCount,
    impactScore,
  };
};

export const getProfilePosts = async (
  username: string,
  page: number,
  limit: number,
  currentUserId?: string
) => {
  const user = await db.query.usersTable.findFirst({
    where: and(eq(usersTable.username, username), eq(usersTable.isDeleted, false)),
    columns: { id: true }
  });

  if (!user) throw new Error("User not found");

  const offset = (page - 1) * limit;

  const whereClause = and(
    eq(postsTable.authorId, user.id),
    eq(postsTable.isDeleted, false),
    currentUserId === user.id ? undefined : eq(postsTable.visibility, "public")
  );

  // 1. Get total count
  const [countResult] = await db
    .select({ count: sql<number>`count(*)` })
    .from(postsTable)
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
      authorId: postsTable.authorId,
      
      // Author details (needed for post card usually, even if we know the author)
      author: {
        id: usersTable.id,
        username: usersTable.username,
        name: usersTable.name,
        image: usersTable.image,
      },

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
    .innerJoin(usersTable, eq(postsTable.authorId, usersTable.id))
    .leftJoin(postLikesTable, eq(postLikesTable.postId, postsTable.id))
    .leftJoin(postViewsTable, eq(postViewsTable.postId, postsTable.id))
    .leftJoin(postSavesTable, eq(postSavesTable.postId, postsTable.id))
    .where(whereClause)
    .groupBy(postsTable.id, usersTable.id)
    .orderBy(desc(postsTable.createdAt))
    .limit(limit)
    .offset(offset);

  // Sign URLs
  await Promise.all(
    posts.map(async (post) => {
      if (post.author && post.author.image) {
        post.author.image = (await signUrl(post.author.image)) || post.author.image;
      }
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

const getUserActivities = async (userId: string) => {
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

export const getMyProfile = async (userId: string) => {
  const userResult = await db.query.usersTable.findFirst({
    where: eq(usersTable.id, userId),
    with: {
      links: true,
    },
    // Excluding password hash
    columns: {
      passwordHash: false,
    }
  });

  if (!userResult) throw new Error("User not found");

  // Manually add connections count for now as it's a raw SQL field
  const [statsResult] = await db.select({
      connections: sql<number>`(SELECT COUNT(*) FROM ${followsTable} f WHERE (f.follower_id = ${userId} OR f.following_id = ${userId}) AND f.status = 'accepted')`,
  }).from(usersTable).where(eq(usersTable.id, userId));


  const userWithDetails = {
      ...userResult,
      connections: Number(statsResult?.connections || 0),
  }

  if (userWithDetails.image) {
    userWithDetails.image = await signUrl(userWithDetails.image);
  }

  const activities = await getUserActivities(userId);
  const stats = await getProfileStats(userId, false);

  return {
    user: userWithDetails,
    stats,
    activities
  };
};

export const getPublicProfile = async (identifier: string, currentUserId?: string) => {
  const userResult = await db.query.usersTable.findFirst({
      where: and(
        or(eq(usersTable.username, identifier), eq(usersTable.id, identifier)),
        eq(usersTable.isDeleted, false)
      ),
      with: {
        links: true,
      },
      columns: {
        passwordHash: false,
      }
  });

  if (!userResult) throw new Error("User not found");

  // Manually add connections and detailed connection status
   const [statsResult] = await db.select({
      connections: sql<number>`(SELECT COUNT(*) FROM ${followsTable} f WHERE (f.follower_id = ${userResult.id} OR f.following_id = ${userResult.id}) AND f.status = 'accepted')`,
      isConnected: currentUserId
        ? sql<boolean>`(
            SELECT EXISTS (
              SELECT 1 FROM ${followsTable} f 
              WHERE (
                (f.follower_id = ${currentUserId} AND f.following_id = ${userResult.id}) 
                OR 
                (f.follower_id = ${userResult.id} AND f.following_id = ${currentUserId})
              ) 
              AND f.status = 'accepted'
            )
          )`
        : sql<boolean>`false`,
      connectionStatus: currentUserId
        ? sql<string>`(
            SELECT COALESCE((
              SELECT 
                CASE 
                  WHEN status = 'accepted' THEN 'accepted'
                  WHEN follower_id = ${currentUserId} THEN 'pending_sent'
                  ELSE 'pending_received'
                END
              FROM ${followsTable}
              WHERE (follower_id = ${currentUserId} AND following_id = ${userResult.id})
                 OR (follower_id = ${userResult.id} AND following_id = ${currentUserId})
              ORDER BY (CASE WHEN status = 'accepted' THEN 0 ELSE 1 END) ASC
              LIMIT 1
            ), 'none')
          )`
        : sql<string>`'none'`,
    }).from(usersTable).where(eq(usersTable.id, userResult.id));

  const userWithDetails = {
      ...userResult,
      connections: Number(statsResult?.connections || 0),
      isConnected: statsResult?.isConnected || false,
      connectionStatus: (statsResult?.connectionStatus || 'none') as 'none' | 'pending_sent' | 'pending_received' | 'accepted'
  };


  if (userWithDetails.image) {
    userWithDetails.image = await signUrl(userWithDetails.image);
  }

  const stats = await getProfileStats(userWithDetails.id, true);

  return {
    user: userWithDetails,
    stats
  };
};

export const updateProfileImage = async (userId: string, imageUrl: string) => {
  // 1. Get current user image to delete it from S3
  const user = await db.query.usersTable.findFirst({
    where: eq(usersTable.id, userId),
    columns: { image: true }
  });

  if (user && user.image) {
      try {
          await deleteFileFromS3(user.image);
      } catch (err) {
          console.warn("Failed to delete old avatar from S3:", err);
      }
  }

  // 2. Update with new image
  const [updated] = await db
    .update(usersTable)
    .set({ image: imageUrl, updatedAt: new Date() })
    .where(eq(usersTable.id, userId))
    .returning();
  
  if (updated && updated.image) {
    updated.image = await signUrl(updated.image);
  }

  return updated;
};

export const updateProfileDetails = async (userId: string, data: {
  name?: string;
  headline?: string;
  bio?: string;
  location?: string;
  department?: string;
  links?: { type: string; url: string }[];
}) => {
    const { links, ...userData } = data;

    const updatedUser = await db.transaction(async (tx) => {
        const [user] = await tx.update(usersTable)
            .set({ ...userData, updatedAt: new Date() })
            .where(eq(usersTable.id, userId))
            .returning();
        
        // Handle links
        if (links) {
            // Delete old links
            await tx.delete(userLinksTable).where(eq(userLinksTable.userId, userId));
            // Insert new links
            if (links.length > 0) {
                const newLinks = links
                    .filter(link => link.url)
                    .map(link => ({ ...link, userId }));
                await tx.insert(userLinksTable).values(newLinks);
            }
        }

        return user;
    });
    
    return updatedUser;
}

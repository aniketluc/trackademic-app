import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { postsTable } from "../../db/schema/posts.js";
import { usersTable } from "../../db/schema/users.js";
import { followsTable } from "../../db/schema/follows.js";
import { postLikesTable } from "../../db/schema/post-likes.js";
import { postSavesTable } from "../../db/schema/post-saves.js";
import { postViewsTable } from "../../db/schema/post-views.js";
import { userLinksTable } from "../../db/schema/user-links.js"; // Import userLinksTable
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

  const posts = await fetchPostsWithStats(userId, userId, false);
  const activities = await getUserActivities(userId);

  const totalLikes = posts.reduce((sum, p) => sum + p.stats.likes, 0);
  const totalSaves = posts.reduce((sum, p) => sum + p.stats.saves, 0);
  const totalViews = posts.reduce((sum, p) => sum + p.stats.views, 0);
  const verifiedCount = posts.filter((p) => p.verificationStatus === "verified").length;

  const impactScore = (totalLikes * 10) + (totalSaves * 20) + (totalViews * 1) + (verifiedCount * 50);

  const stats = {
    totalPosts: posts.length,
    publicPosts: posts.filter((p) => p.visibility === "public").length,
    verifiedPosts: verifiedCount,
    impactScore,
  };

  return {
    user: userWithDetails,
    stats,
    posts,
    activities
  };
};

export const getPublicProfile = async (username: string, currentUserId?: number) => {
  const userResult = await db.query.usersTable.findFirst({
      where: eq(usersTable.username, username),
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
        ? sql<boolean>`EXISTS (
            SELECT 1 FROM ${followsTable} f 
            WHERE (
              (f.follower_id = ${currentUserId} AND f.following_id = ${userResult.id}) 
              OR 
              (f.follower_id = ${userResult.id} AND f.following_id = ${currentUserId})
            ) 
            AND f.status = 'accepted'
          )`
        : sql<boolean>`false`,
      connectionStatus: currentUserId
        ? sql<string>`(
            SELECT 
              CASE 
                WHEN status = 'accepted' THEN 'accepted'
                WHEN follower_id = ${currentUserId} THEN 'pending_sent'
                ELSE 'pending_received'
              END
            FROM ${followsTable}
            WHERE (follower_id = ${currentUserId} AND following_id = ${userResult.id})
               OR (follower_id = ${userResult.id} AND following_id = ${currentUserId})
            LIMIT 1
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

  const posts = await fetchPostsWithStats(userWithDetails.id, currentUserId, true);

  const totalLikes = posts.reduce((sum, p) => sum + p.stats.likes, 0);
  const totalSaves = posts.reduce((sum, p) => sum + p.stats.saves, 0);
  const totalViews = posts.reduce((sum, p) => sum + p.stats.views, 0);
  const verifiedCount = posts.filter((p) => p.verificationStatus === "verified").length;

  const impactScore = (totalLikes * 10) + (totalSaves * 20) + (totalViews * 1) + (verifiedCount * 50);

  return {
    user: userWithDetails,
    posts,
    stats: {
      impactScore
    }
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

export const updateProfileDetails = async (userId: number, data: {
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

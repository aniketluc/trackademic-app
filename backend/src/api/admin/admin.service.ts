import { and, desc, eq, sql, count, isNull, or } from "drizzle-orm";
import { db } from "../../db/index.js";
import { postsTable } from "../../db/schema/posts.js";
import { usersTable } from "../../db/schema/users.js";
import { postFilesTable } from "../../db/schema/post-files.js";
import { postLikesTable } from "../../db/schema/post-likes.js";
import { postSavesTable } from "../../db/schema/post-saves.js";
import { postViewsTable } from "../../db/schema/post-views.js";
import { followsTable } from "../../db/schema/follows.js";
import { notificationsTable } from "../../db/schema/notifications.js";
import { userLinksTable } from "../../db/schema/user-links.js";
import { emailVerificationTokensTable } from "../../db/schema/email-verification.js";
import { eventsTable } from "../../db/schema/events.js";
import { signUrl, deleteFileFromS3 } from "../../utils/s3.js";
import { generatePlatformInsights } from "../../utils/ai.service.js";
import { invalidatePostsCache } from "../posts/posts.service.js";

export const getDashboardStats = async () => {
  const [userCount] = await db.select({ value: count() }).from(usersTable).where(eq(usersTable.isDeleted, false));
  const [postCount] = await db.select({ value: count() }).from(postsTable).where(eq(postsTable.isDeleted, false));
  const [pendingCount] = await db
    .select({ value: count() })
    .from(postsTable)
    .where(and(eq(postsTable.verificationStatus, "pending"), eq(postsTable.isDeleted, false)));
  const [verifiedCount] = await db
    .select({ value: count() })
    .from(postsTable)
    .where(and(eq(postsTable.verificationStatus, "verified"), eq(postsTable.isDeleted, false)));

  // Recent activity (last 7 days)
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);
    return d;
  }).reverse();

  const activityData = await Promise.all(
    last7Days.map(async (date) => {
      const nextDate = new Date(date);
      nextDate.setDate(date.getDate() + 1);

      const [posts] = await db
        .select({ value: count() })
        .from(postsTable)
        .where(
          and(
            sql`${postsTable.createdAt} >= ${date}`,
            sql`${postsTable.createdAt} < ${nextDate}`,
            eq(postsTable.isDeleted, false)
          )
        );

      const [users] = await db
        .select({ value: count() })
        .from(usersTable)
        .where(
          and(
            sql`${usersTable.createdAt} >= ${date}`,
            sql`${usersTable.createdAt} < ${nextDate}`,
            eq(usersTable.isDeleted, false)
          )
        );

      return {
        date: date.toISOString().split('T')[0] as string,
        posts: posts?.value || 0,
        users: users?.value || 0,
      };
    })
  );

  // Post types distribution
  const postTypes = await db
    .select({
      type: postsTable.type,
      count: count(),
    })
    .from(postsTable)
    .where(eq(postsTable.isDeleted, false))
    .groupBy(postsTable.type);

  const recentUsers = await db
    .select({
      id: usersTable.id,
      name: usersTable.name,
      username: usersTable.username,
      email: usersTable.email,
      createdAt: usersTable.createdAt,
      image: usersTable.image
    })
    .from(usersTable)
    .where(eq(usersTable.isDeleted, false))
    .orderBy(desc(usersTable.createdAt))
    .limit(5);

  const platformInsights = await generatePlatformInsights({
    users: userCount?.value || 0,
    posts: postCount?.value || 0,
    pendingPosts: pendingCount?.value || 0,
    postTypes: postTypes.map(pt => ({ type: pt.type, count: Number(pt.count) })),
    activity: activityData
  });

  return {
    users: userCount?.value || 0,
    posts: postCount?.value || 0,
    pendingPosts: pendingCount?.value || 0,
    verifiedPosts: verifiedCount?.value || 0,
    activity: activityData,
    postTypes: postTypes,
    recentUsers: recentUsers,
    platformInsights: platformInsights
  };
};

/* Pending posts */
export const getPendingPosts = async (page?: number, limit?: number) => {
  // Get total count of pending, non-deleted posts
  const [countResult] = await db
    .select({ count: count() })
    .from(postsTable)
    .where(
      and(
        eq(postsTable.verificationStatus, "pending"),
        eq(postsTable.isDeleted, false)
      )
    );
  
  const total = Number(countResult?.count || 0);

  // Fetch pending posts with author and files details
  const posts = await db.query.postsTable.findMany({
    where: (posts, { and, eq }) => 
      and(eq(posts.verificationStatus, "pending"), eq(posts.isDeleted, false)),
    with: {
      author: {
        columns: {
          id: true,
          username: true,
          email: true,
          name: true,
        }
      },
      files: true,
    },
    orderBy: (posts, { desc }) => [desc(posts.createdAt)],
    limit: limit,
    offset: page && limit ? (page - 1) * limit : undefined
  });

  // Sign URLs for files
  const signedPosts = await Promise.all(
    (posts as any[]).map(async (post) => {
      if (post.files) {
        post.files = await Promise.all(
          post.files.map(async (file: any) => ({
            ...file,
            fileUrl: (await signUrl(file.fileUrl)) || file.fileUrl,
          }))
        );
      }
      return post;
    })
  );
  
  return { data: signedPosts, total };
};

/* Single post with files */
export const getPostForReview = async (postId: string) => {
  const post = await db.query.postsTable.findFirst({
    where: eq(postsTable.id, postId),
    with: {
      author: true,
      files: true,
      insights: true,
    },
  });

  if (!post) throw new Error("Post not found");

  // Sign URLs
  if (post.author && post.author.image) {
    post.author.image = await signUrl(post.author.image);
  }

  if (post.files) {
    post.files = await Promise.all(
      post.files.map(async (file) => ({
        ...file,
        fileUrl: (await signUrl(file.fileUrl)) || file.fileUrl,
      }))
    );
  }

  return post;
};

/* Verify post */
export const verifyPost = async (postId: string) => {
  const [post] = await db
    .update(postsTable)
    .set({
      verificationStatus: "verified",
      verifiedBy: "admin",
      verifiedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(postsTable.id, postId))
    .returning();

  if (!post) throw new Error("Verification failed");

  // Invalidate cache
  await invalidatePostsCache(postId);

  // Create notification for author
  await db.insert(notificationsTable).values({
    recipientId: post.authorId,
    type: "post_verified",
    referenceId: post.id,
    content: `Your post "${post.title}" has been verified!`,
    isRead: false,
  });

  return post;
};

/* Reject post */
export const rejectPost = async (postId: string, reason?: string) => {
  const [post] = await db
    .update(postsTable)
    .set({
      verificationStatus: "rejected",
      verifiedBy: "admin",
      verifiedAt: new Date(),
      rejectionReason: reason,
      updatedAt: new Date(),
    })
    .where(eq(postsTable.id, postId))
    .returning();

  if (!post) throw new Error("Rejection failed");

  // Invalidate cache
  await invalidatePostsCache(postId);

  // Create notification for author
  await db.insert(notificationsTable).values({
    recipientId: post.authorId,
    type: "post_rejected",
    referenceId: post.id,
    content: `Your post "${post.title}" has been rejected.${reason ? ` Reason: ${reason}` : ""}`,
    isRead: false,
  });

  return post;
};

/* User management */
export const removeUser = async (userId: string) => {
  return await db.transaction(async (tx) => {
    // 1. Get user data to delete S3 files
    const user = await tx.query.usersTable.findFirst({
        where: eq(usersTable.id, userId),
    });

    if (!user) throw new Error("User not found");
    if (user.role === "admin") throw new Error("Admins cannot be deleted");

    // 2. Get all user's posts to delete their S3 files
    const userPosts = await tx.query.postsTable.findMany({
        where: eq(postsTable.authorId, userId),
        with: { files: true }
    });

    // Delete files for each post from S3
    for (const post of userPosts) {
        if (post.files) {
            for (const file of post.files) {
                try {
                    await deleteFileFromS3(file.fileUrl);
                } catch (err) {
                    console.error(`Failed to delete post file ${file.fileUrl} from S3:`, err);
                }
            }
        }
    }

    // 3. Get all user's lab files to delete from S3
    const { labFilesTable } = await import("../../db/schema/labs.js");
    const userLabFiles = await tx.query.labFilesTable.findMany({
        where: eq(labFilesTable.uploaderId, userId),
    });

    for (const file of userLabFiles) {
        try {
            await deleteFileFromS3(file.fileUrl);
        } catch (err) {
            console.error(`Failed to delete lab file ${file.fileUrl} from S3:`, err);
        }
    }

    // 4. Delete avatar from S3
    if (user.image) {
        try {
            await deleteFileFromS3(user.image);
        } catch (err) {
            console.error(`Failed to delete avatar ${user.image} from S3:`, err);
        }
    }

    // 5. Delete the user
    // The database is configured with CASCADE deletes for:
    // - postsTable (author_id)
    // - eventsTable (organizer_id)
    // - conversationsTable (user1_id, user2_id)
    // - messagesTable (sender_id, receiver_id)
    // - labsTable (creator_id)
    // - labMembersTable (user_id)
    // - labFilesTable (uploader_id)
    // - followsTable (follower_id, following_id)
    // - postInsightsTable (post_id) -> cascade from postsTable
    // - postFilesTable (post_id) -> cascade from postsTable (Need to verify this one)

    const [deletedUser] = await tx
      .delete(usersTable)
      .where(eq(usersTable.id, userId))
      .returning();
    
    return deletedUser;
  });
};

export const getAllUsers = async (page?: number, limit?: number) => {
// ... (rest of service remains similar, just update param types)
  const [countResult] = await db.select({ count: count() }).from(usersTable).where(or(eq(usersTable.isDeleted, false), isNull(usersTable.isDeleted)));
  const total = Number(countResult?.count || 0);

  let query = db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      name: usersTable.name,
      email: usersTable.email,
      role: usersTable.role,
      isEmailVerified: usersTable.isEmailVerified,
      isActive: usersTable.isActive,
      isDeleted: usersTable.isDeleted,
      createdAt: usersTable.createdAt,
      image: usersTable.image,
    })
    .from(usersTable)
    .where(or(eq(usersTable.isDeleted, false), isNull(usersTable.isDeleted)))
    .orderBy(desc(usersTable.createdAt))
    .$dynamic();

  if (page && limit) {
    query = query.limit(limit).offset((page - 1) * limit);
  }

  const users = await query;

  // Sign avatars
  const signedUsers = await Promise.all(
    users.map(async (user) => {
      if (user.image) {
        user.image = await signUrl(user.image);
      }
      return user;
    })
  );

  return { data: signedUsers, total };
};

/* All posts management */
export const getAllPosts = async (page?: number, limit?: number) => {
  const [countResult] = await db
    .select({ count: count() })
    .from(postsTable)
    .where(eq(postsTable.isDeleted, false));
  const total = Number(countResult?.count || 0);

  const posts = await db.query.postsTable.findMany({
    where: (posts, { eq }) => eq(posts.isDeleted, false),
    with: {
      author: {
        columns: {
          id: true,
          username: true,
          name: true,
        }
      },
      files: true,
    },
    orderBy: (posts, { desc }) => [desc(posts.createdAt)],
    limit: limit,
    offset: page && limit ? (page - 1) * limit : undefined
  });

  // Sign URLs for each post's files
  const signedPosts = await Promise.all(
    (posts as any[]).map(async (post) => {
      if (post.files) {
        post.files = await Promise.all(
          post.files.map(async (file: any) => ({
            ...file,
            fileUrl: (await signUrl(file.fileUrl)) || file.fileUrl,
          }))
        );
      }
      return post;
    })
  );

  return { data: signedPosts, total };
};

/* User-specific posts */
export const getUserPosts = async (userId: string, page?: number, limit?: number) => {
  const [countResult] = await db
    .select({ count: count() })
    .from(postsTable)
    .where(and(eq(postsTable.authorId, userId), eq(postsTable.isDeleted, false)));
  const total = Number(countResult?.count || 0);

  const posts = await db.query.postsTable.findMany({
    where: (posts, { and, eq }) => and(eq(posts.authorId, userId), eq(posts.isDeleted, false)),
    with: {
      author: {
        columns: {
          id: true,
          username: true,
          name: true,
        }
      },
      files: true,
    },
    orderBy: (posts, { desc }) => [desc(posts.createdAt)],
    limit: limit,
    offset: page && limit ? (page - 1) * limit : undefined
  });

  // Sign URLs
  const signedPosts = await Promise.all(
    (posts as any[]).map(async (post) => {
      if (post.files) {
        post.files = await Promise.all(
          post.files.map(async (file: any) => ({
            ...file,
            fileUrl: (await signUrl(file.fileUrl)) || file.fileUrl,
          }))
        );
      }
      return post;
    })
  );

  return { data: signedPosts, total };
};

/* Delete post */
export const removePost = async (postId: string) => {
  const [post] = await db
    .update(postsTable)
    .set({ isDeleted: true, updatedAt: new Date() })
    .where(eq(postsTable.id, postId))
    .returning();
  
  if (!post) throw new Error("Post deletion failed");
  return post;
};

/* Update Post Visibility */
export const updatePostVisibility = async (postId: string, visibility: "public" | "private") => {
  const [post] = await db
    .update(postsTable)
    .set({ visibility, updatedAt: new Date() })
    .where(eq(postsTable.id, postId))
    .returning();
  
  if (!post) throw new Error("Post visibility update failed");

  // Invalidate cache
  await invalidatePostsCache(postId);

  return post;
};

/* Update User Role */
export const updateUserRole = async (userId: string, role: "user" | "admin" | "faculty") => {
  const [user] = await db
    .update(usersTable)
    .set({ role, updatedAt: new Date() })
    .where(eq(usersTable.id, userId))
    .returning();
  
  if (!user) throw new Error("User role update failed");
  return user;
};

/* Toggle User Status (Ban/Unban) */
export const toggleUserActiveStatus = async (userId: string, isActive: boolean) => {
  const [user] = await db
    .update(usersTable)
    .set({ isActive, updatedAt: new Date() })
    .where(eq(usersTable.id, userId))
    .returning();
  
  if (!user) throw new Error("User status update failed");
  return user;
};

/* Update User Avatar */
export const updateUserAvatar = async (userId: string, imageUrl: string) => {
  // 1. Get current user image to delete it from S3
  const userRecord = await db.query.usersTable.findFirst({
    where: eq(usersTable.id, userId),
    columns: { image: true }
  });

  if (userRecord && userRecord.image) {
      try {
          await deleteFileFromS3(userRecord.image);
      } catch (err) {
          console.warn("Failed to delete old avatar from S3:", err);
      }
  }

  const [user] = await db
    .update(usersTable)
    .set({ image: imageUrl, updatedAt: new Date() })
    .where(eq(usersTable.id, userId))
    .returning();
  
  if (!user) throw new Error("User avatar update failed");
  return user;
};

/* Events Management */
export const getAllEventsAdmin = async () => {
return db
    .select({
      id: eventsTable.id,
      title: eventsTable.title,
      description: eventsTable.description,
      location: eventsTable.location,
      eventDate: eventsTable.eventDate,
      isDeleted: eventsTable.isDeleted,
      createdAt: eventsTable.createdAt,
      organizer: {
        id: usersTable.id,
        username: usersTable.username,
        name: usersTable.name,
      },
    })
    .from(eventsTable)
    .innerJoin(usersTable, eq(eventsTable.organizerId, usersTable.id))
    .where(eq(eventsTable.isDeleted, false))
    .orderBy(desc(eventsTable.createdAt));
};

export const removeEventAdmin = async (id: string) => {
  const [event] = await db
    .update(eventsTable)
    .set({ isDeleted: true, updatedAt: new Date() })
    .where(eq(eventsTable.id, id))
    .returning();
  return event;
};

export const createEvent = async (data: {
  organizerId: string;
  title: string;
  description: string;
  location: string;
  eventDate: Date;
  image?: string;
}) => {
  // 1. Mark all existing events as deleted
  await db.update(eventsTable).set({ isDeleted: true });

  // 2. Insert the new single event
  const [event] = await db.insert(eventsTable).values(data).returning();
  return event;
};

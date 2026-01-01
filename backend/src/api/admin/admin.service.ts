import { and, desc, eq, sql, count } from "drizzle-orm";
import { db } from "../../db/index.js";
import { postsTable } from "../../db/schema/posts.js";
import { usersTable } from "../../db/schema/users.js";
import { eventsTable } from "../../db/schema/events.js";
import { signUrl } from "../../utils/s3.js";
import { generatePlatformInsights } from "../../utils/ai.service.js";

export const getDashboardStats = async () => {
  const [userCount] = await db.select({ value: count() }).from(usersTable);
  const [postCount] = await db.select({ value: count() }).from(postsTable);
  const [pendingCount] = await db
    .select({ value: count() })
    .from(postsTable)
    .where(eq(postsTable.verificationStatus, "pending"));
  const [verifiedCount] = await db
    .select({ value: count() })
    .from(postsTable)
    .where(eq(postsTable.verificationStatus, "verified"));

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
            sql`${postsTable.createdAt} < ${nextDate}`
          )
        );

      const [users] = await db
        .select({ value: count() })
        .from(usersTable)
        .where(
          and(
            sql`${usersTable.createdAt} >= ${date}`,
            sql`${usersTable.createdAt} < ${nextDate}`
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
export const getPendingPosts = async () => {
  // First, let's see all posts to debug
  const allPosts = await db.query.postsTable.findMany({
    columns: {
      id: true,
      title: true,
      verificationStatus: true,
      isDeleted: true,
      createdAt: true
    }
  });
  
  console.log(`[DEBUG] All posts in database:`);
  allPosts.forEach(post => {
    console.log(`[DEBUG] Post ID: ${post.id}, Title: ${post.title}, Status: ${post.verificationStatus}, Deleted: ${post.isDeleted}`);
  });
  
  const posts = await db.query.postsTable.findMany({
    where: (posts, { and, eq }) => and(eq(posts.verificationStatus, "pending"), eq(posts.isDeleted, false)),
    with: {
      author: {
        columns: {
          id: true,
          username: true,
          email: true,
        }
      }
    },
    orderBy: (posts, { desc }) => [desc(posts.createdAt)]
  });
  
  console.log(`[PENDING POSTS] Found ${posts.length} pending posts`);
  posts.forEach(post => {
    console.log(`[PENDING POST] ID: ${post.id}, Status: ${post.verificationStatus}, Deleted: ${post.isDeleted}`);
  });
  
  return posts;
};

/* Single post with files */
export const getPostForReview = async (postId: number) => {
  const post = await db.query.postsTable.findFirst({
    where: eq(postsTable.id, postId),
    with: {
      author: true,
      files: true,
      insights: true,
    },
  });

  if (!post) throw new Error("Post not found");

  return post;
};

/* Verify post */
export const verifyPost = async (postId: number) => {
  const [post] = await db
    .update(postsTable)
    .set({
      verificationStatus: "verified",
      verifiedBy: "admin",
      verifiedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(postsTable.id, postId),
        eq(postsTable.verificationStatus, "pending")
      )
    )
    .returning();

  if (!post) throw new Error("Verification failed");

  return post;
};

/* Reject post */
export const rejectPost = async (postId: number, reason?: string) => {
  const [post] = await db
    .update(postsTable)
    .set({
      verificationStatus: "rejected",
      verifiedBy: "admin",
      verifiedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(postsTable.id, postId),
        eq(postsTable.verificationStatus, "pending")
      )
    )
    .returning();

  if (!post) throw new Error("Rejection failed");

  // optional: store reason later in moderation_logs table

  return post;
};

/* User management */
export const removeUser = async (userId: number) => {
  const [user] = await db
    .delete(usersTable)
    .where(and(eq(usersTable.id, userId), sql`${usersTable.role} != 'admin'`))
    .returning();
  
  if (!user) throw new Error("User deletion failed (Admins cannot be deleted)");
  return user;
};

export const getAllUsers = async () => {
  const users = await db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      name: usersTable.name,
      email: usersTable.email,
      role: usersTable.role,
      isEmailVerified: usersTable.isEmailVerified,
      isActive: usersTable.isActive,
      createdAt: usersTable.createdAt,
      image: usersTable.image,
    })
    .from(usersTable)
    .orderBy(desc(usersTable.createdAt));

  // Sign avatars
  return Promise.all(
    users.map(async (user) => {
      if (user.image) {
        user.image = await signUrl(user.image);
      }
      return user;
    })
  );
};

/* All posts management */
export const getAllPosts = async () => {
  return db.query.postsTable.findMany({
    where: (posts, { eq }) => eq(posts.isDeleted, false),
    with: {
      author: {
        columns: {
          id: true,
          username: true,
          name: true,
        }
      }
    },
    orderBy: (posts, { desc }) => [desc(posts.createdAt)]
  });
};

/* User-specific posts */
export const getUserPosts = async (userId: number) => {
  return db.query.postsTable.findMany({
    where: (posts, { and, eq }) => and(eq(posts.authorId, userId), eq(posts.isDeleted, false)),
    with: {
      author: {
        columns: {
          id: true,
          username: true,
          name: true,
        }
      }
    },
    orderBy: (posts, { desc }) => [desc(posts.createdAt)]
  });
};

/* Delete post */
export const removePost = async (postId: number) => {
  const [post] = await db
    .update(postsTable)
    .set({ isDeleted: true, updatedAt: new Date() })
    .where(eq(postsTable.id, postId))
    .returning();
  
  if (!post) throw new Error("Post deletion failed");
  return post;
};

/* Update User Role */
export const updateUserRole = async (userId: number, role: "user" | "admin" | "faculty") => {
  const [user] = await db
    .update(usersTable)
    .set({ role, updatedAt: new Date() })
    .where(eq(usersTable.id, userId))
    .returning();
  
  if (!user) throw new Error("User role update failed");
  return user;
};

/* Toggle User Status (Ban/Unban) */
export const toggleUserActiveStatus = async (userId: number, isActive: boolean) => {
  const [user] = await db
    .update(usersTable)
    .set({ isActive, updatedAt: new Date() })
    .where(eq(usersTable.id, userId))
    .returning();
  
  if (!user) throw new Error("User status update failed");
  return user;
};

/* Update User Avatar */
export const updateUserAvatar = async (userId: number, imageUrl: string) => {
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

export const removeEventAdmin = async (id: number) => {
  const [event] = await db
    .update(eventsTable)
    .set({ isDeleted: true, updatedAt: new Date() })
    .where(eq(eventsTable.id, id))
    .returning();
  return event;
};

export const createEvent = async (data: {
  organizerId: number;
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

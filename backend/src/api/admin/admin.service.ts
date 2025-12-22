import { and, desc, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { postsTable } from "../../db/schema/posts.js";
import { usersTable } from "../../db/schema/users.js";

/* Pending posts */
export const getPendingPosts = async () => {
  return db
    .select({
      id: postsTable.id,
      title: postsTable.title,
      type: postsTable.type,
      createdAt: postsTable.createdAt,
      author: {
        id: usersTable.id,
        username: usersTable.username,
        email: usersTable.email,
      },
    })
    .from(postsTable)
    .innerJoin(usersTable, eq(postsTable.authorId, usersTable.id))
    .where(
      and(
        eq(postsTable.verificationStatus, "pending"),
        eq(postsTable.isDeleted, false)
      )
    )
    .orderBy(desc(postsTable.createdAt));
};

/* Single post with files */
export const getPostForReview = async (postId: number) => {
  const post = await db.query.postsTable.findFirst({
    where: eq(postsTable.id, postId),
    with: {
      author: true,
      files: true,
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
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(postsTable.id, postId),
        eq(postsTable.verificationStatus, "rejected")
      )
    )
    .returning();

  if (!post) throw new Error("Rejection failed");

  // optional: store reason later in moderation_logs table

  return post;
};

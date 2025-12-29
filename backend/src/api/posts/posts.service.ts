import { and, eq, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { postFilesTable } from "../../db/schema/post-files.js";
import { postsTable } from "../../db/schema/posts.js";
import { postLikesTable } from "../../db/schema/post-likes.js";
import { postSavesTable } from "../../db/schema/post-saves.js";
import { postViewsTable } from "../../db/schema/post-views.js";

type PostFileType = "pdf" | "docx" | "image";

const getFileType = (mimetype: string): PostFileType => {
  if (mimetype.startsWith("image/")) return "image";
  if (mimetype === "application/pdf") return "pdf";
  return "docx";
};

export const createPost = async (
  authorId: number,
  data: {
    title: string;
    description?: string;
    type: "research" | "achievement";
    visibility: "public" | "private";
  },
  files: { location: string; mimetype: string }[]
) => {
  const result = await db
    .insert(postsTable)
    .values({
      authorId,
      ...data,
    })
    .returning();

  const post = result[0];

  if (!post) {
    throw new Error("Failed to create post");
  }

  if (files.length) {
    await db.insert(postFilesTable).values(
      files.map((file) => ({
        postId: post.id,
        fileUrl: file.location,
        fileType: getFileType(file.mimetype),
      }))
    );
  }

  return post;
};

import { signUrl } from "../../utils/s3.js";

export const getPostById = async (postId: number, userId?: number) => {
  const post = await db.query.postsTable.findFirst({
    where: and(eq(postsTable.id, postId), eq(postsTable.isDeleted, false)),
    with: {
      author: {
        columns: {
          passwordHash: false,
        },
      },
      files: true,
    },
  });

  if (post) {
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
  }

  if (!post) return null;

  const [stats] = await db
    .select({
      likes: sql<number>`count(distinct ${postLikesTable.id})`,
      saves: sql<number>`count(distinct ${postSavesTable.id})`,
      views: sql<number>`count(distinct ${postViewsTable.id})`,
      isLiked: userId
        ? sql<boolean>`EXISTS (SELECT 1 FROM ${postLikesTable} pl WHERE pl.post_id = ${postsTable.id} AND pl.user_id = ${userId})`
        : sql<boolean>`false`,
      isSaved: userId
        ? sql<boolean>`EXISTS (SELECT 1 FROM ${postSavesTable} ps WHERE ps.post_id = ${postsTable.id} AND ps.user_id = ${userId})`
        : sql<boolean>`false`,
    })
    .from(postsTable)
    .leftJoin(postLikesTable, eq(postLikesTable.postId, postsTable.id))
    .leftJoin(postSavesTable, eq(postSavesTable.postId, postsTable.id))
    .leftJoin(postViewsTable, eq(postViewsTable.postId, postsTable.id))
    .where(eq(postsTable.id, postId))
    .groupBy(postsTable.id);

  return {
    ...post,
    stats: {
      likes: Number(stats?.likes || 0),
      saves: Number(stats?.saves || 0),
      views: Number(stats?.views || 0),
    },
    isLiked: stats?.isLiked || false,
    isSaved: stats?.isSaved || false,
  };
};

export const recordView = async (
  postId: number,
  userId?: number,
  ipAddress?: string
) => {
  try {
    await db.insert(postViewsTable).values({
      postId,
      userId,
      ipAddress,
    });
  } catch (err) {
    // Ignore errors (e.g. if we add unique constraints later)
    console.error("Failed to record view", err);
  }
};

export const updatePost = async (
  postId: number,
  userId: number,
  data: {
    title?: string;
    description?: string;
    visibility?: "public" | "private";
  },
  files?: { location: string; mimetype: string }[]
) => {
  const post = await getPostById(postId);

  if (!post) throw new Error("Post not found");
  if (post.authorId !== userId) throw new Error("Forbidden");

  const [updated] = await db
    .update(postsTable)
    .set({
      ...data,
      verificationStatus: "pending",
      verifiedBy: null,
      updatedAt: new Date(),
    })
    .where(eq(postsTable.id, postId))
    .returning();

  if (!updated) throw new Error("Update failed");

  if (files?.length) {
    await db.insert(postFilesTable).values(
      files.map((file) => ({
        postId: updated.id,
        fileUrl: file.location,
        fileType: getFileType(file.mimetype),
      }))
    );
  }

  return updated;
};

/* ---------- DELETE POST ---------- */
export const deletePost = async (postId: number, userId: number) => {
  const post = await getPostById(postId);

  if (!post) throw new Error("Post not found");
  if (post.authorId !== userId) throw new Error("Forbidden");

  await db
    .update(postsTable)
    .set({ isDeleted: true })
    .where(eq(postsTable.id, postId));
};

export const getPostStats = async (postId: number) => {
  const [stats] = await db
    .select({
      likes: sql<number>`count(distinct ${postLikesTable.id})`,
      saves: sql<number>`count(distinct ${postSavesTable.id})`,
      views: sql<number>`count(distinct ${postViewsTable.id})`,
    })
    .from(postsTable)
    .leftJoin(postLikesTable, eq(postLikesTable.postId, postsTable.id))
    .leftJoin(postSavesTable, eq(postSavesTable.postId, postsTable.id))
    .leftJoin(postViewsTable, eq(postViewsTable.postId, postsTable.id))
    .where(eq(postsTable.id, postId))
    .groupBy(postsTable.id);

  return {
    likes: Number(stats?.likes || 0),
    saves: Number(stats?.saves || 0),
    views: Number(stats?.views || 0),
  };
};

import { and, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { postFilesTable } from "../../db/schema/post-files.js";
import { postsTable } from "../../db/schema/posts.js";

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

export const getPostById = async (postId: number) => {
  return db.query.postsTable.findFirst({
    where: and(eq(postsTable.id, postId), eq(postsTable.isDeleted, false)),
  });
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

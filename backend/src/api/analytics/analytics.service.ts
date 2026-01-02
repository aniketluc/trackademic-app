import { and, eq, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { postLikesTable } from "../../db/schema/post-likes.js";
import { postSavesTable } from "../../db/schema/post-saves.js";
import { postViewsTable } from "../../db/schema/post-views.js";

/* ---------- VIEWS ---------- */
export const trackView = async (
  postId: string,
  userId?: string,
  ip?: string
) => {
  await db.insert(postViewsTable).values({
    postId,
    userId,
    ipAddress: ip,
  });
};

/* ---------- LIKES ---------- */
export const likePost = async (postId: string, userId: string) => {
  const existing = await db.query.postLikesTable.findFirst({
    where: and(
      eq(postLikesTable.postId, postId),
      eq(postLikesTable.userId, userId)
    ),
  });

  if (!existing) {
    await db.insert(postLikesTable).values({ postId, userId });
  }
};

export const unlikePost = async (postId: string, userId: string) => {
  await db
    .delete(postLikesTable)
    .where(
      and(eq(postLikesTable.postId, postId), eq(postLikesTable.userId, userId))
    );
};

/* ---------- SAVES ---------- */
export const savePost = async (postId: string, userId: string) => {
  const existing = await db.query.postSavesTable.findFirst({
    where: and(
      eq(postSavesTable.postId, postId),
      eq(postSavesTable.userId, userId)
    ),
  });

  if (!existing) {
    await db.insert(postSavesTable).values({ postId, userId });
  }
};

export const unsavePost = async (postId: string, userId: string) => {
  await db
    .delete(postSavesTable)
    .where(
      and(eq(postSavesTable.postId, postId), eq(postSavesTable.userId, userId))
    );
};

/* ---------- ANALYTICS ---------- */
export const getPostAnalytics = async (postId: string) => {
  const [views] = await db
    .select({ count: sql<number>`count(*)` })
    .from(postViewsTable)
    .where(eq(postViewsTable.postId, postId));

  const [likes] = await db
    .select({ count: sql<number>`count(*)` })
    .from(postLikesTable)
    .where(eq(postLikesTable.postId, postId));

  const [saves] = await db
    .select({ count: sql<number>`count(*)` })
    .from(postSavesTable)
    .where(eq(postSavesTable.postId, postId));

  return {
    views: Number(views?.count ?? 0),
    likes: Number(likes?.count ?? 0),
    saves: Number(saves?.count ?? 0),
  };
};

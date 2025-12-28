import { and, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { postLikesTable } from "../../db/schema/post-likes.js";
import { postSavesTable } from "../../db/schema/post-saves.js";
import { postsTable } from "../../db/schema/posts.js";

export const toggleLike = async (postId: number, userId: number) => {
  const existing = await db.query.postLikesTable.findFirst({
    where: and(
      eq(postLikesTable.postId, postId),
      eq(postLikesTable.userId, userId)
    ),
  });

  if (existing) {
    await db
      .delete(postLikesTable)
      .where(eq(postLikesTable.id, existing.id));
    return { liked: false };
  } else {
    await db.insert(postLikesTable).values({
      postId,
      userId,
    });
    return { liked: true };
  }
};

export const toggleSave = async (postId: number, userId: number) => {
  const existing = await db.query.postSavesTable.findFirst({
    where: and(
      eq(postSavesTable.postId, postId),
      eq(postSavesTable.userId, userId)
    ),
  });

  if (existing) {
    await db
      .delete(postSavesTable)
      .where(eq(postSavesTable.id, existing.id));
    return { saved: false };
  } else {
    await db.insert(postSavesTable).values({
      postId,
      userId,
    });
    return { saved: true };
  }
};

export const getLikedPosts = async (userId: number) => {
  const likes = await db.query.postLikesTable.findMany({
    where: eq(postLikesTable.userId, userId),
    with: {
      post: {
        with: {
          author: {
             columns: {
               passwordHash: false
             }
          }
        }
      }
    }
  });
  return likes.map(l => l.post);
};

export const getSavedPosts = async (userId: number) => {
  const saves = await db.query.postSavesTable.findMany({
    where: eq(postSavesTable.userId, userId),
    with: {
      post: {
        with: {
          author: {
             columns: {
               passwordHash: false
             }
          }
        }
      }
    }
  });
  return saves.map(s => s.post);
};

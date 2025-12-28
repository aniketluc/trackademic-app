import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { postsTable } from "../../db/schema/posts.js";
import { usersTable } from "../../db/schema/users.js";
import { followsTable } from "../../db/schema/follows.js";
import { signUrl } from "../../utils/s3.js";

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

  const posts = await db.query.postsTable.findMany({
    where: and(eq(postsTable.authorId, userId), eq(postsTable.isDeleted, false)),
    orderBy: desc(postsTable.createdAt),
  });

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
  };
};

export const getPublicProfile = async (username: string) => {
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

  const posts = await db.query.postsTable.findMany({
    where: and(
      eq(postsTable.authorId, userWithFollowers.id),
      eq(postsTable.visibility, "public"),
      eq(postsTable.isDeleted, false)
    ),
    orderBy: desc(postsTable.createdAt),
  });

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

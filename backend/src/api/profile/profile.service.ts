import { and, desc, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { postsTable } from "../../db/schema/posts.js";
import { usersTable } from "../../db/schema/users.js";

export const getMyProfile = async (userId: number) => {
  const user = await db.query.usersTable.findFirst({
    where: eq(usersTable.id, userId),
    columns: {
      id: true,
      username: true,
      name: true,
      email: true,
      image: true,
      createdAt: true,
      location: true,
      lastActiveAt: true,
    },
  });

  if (!user) throw new Error("User not found");

  const posts = await db.query.postsTable.findMany({
    where: and(
      eq(postsTable.authorId, userId),
      eq(postsTable.isDeleted, false)
    ),
    orderBy: desc(postsTable.createdAt),
  });

  const stats = {
    totalPosts: posts.length,
    publicPosts: posts.filter((p) => p.visibility === "public").length,
    verifiedPosts: posts.filter((p) => p.verificationStatus === "verified")
      .length,
  };

  return {
    user,
    stats,
    posts,
  };
};

export const getPublicProfile = async (username: string) => {
  const user = await db.query.usersTable.findFirst({
    where: eq(usersTable.username, username),
    columns: {
      id: true,
      username: true,
      name: true,
      image: true,
      createdAt: true,
      isEmailVerified: true,
      role: true,
      location: true,
      lastActiveAt: true,
    },
  });

  if (!user) throw new Error("User not found");

  const posts = await db.query.postsTable.findMany({
    where: and(
      eq(postsTable.authorId, user.id),
      eq(postsTable.visibility, "public"),
      eq(postsTable.isDeleted, false)
    ),
    orderBy: desc(postsTable.createdAt),
  });

  return {
    user,
    posts,
  };
};

export const updateProfileImage = async (userId: number, imageUrl: string) => {
  const [updated] = await db
    .update(usersTable)
    .set({ image: imageUrl })
    .where(eq(usersTable.id, userId))
    .returning();
  
  return updated;
};

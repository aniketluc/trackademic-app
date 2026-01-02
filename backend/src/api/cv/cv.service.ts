import { and, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { postsTable } from "../../db/schema/posts.js";
import { usersTable } from "../../db/schema/users.js";

export const getCVData = async (userId: string) => {
  const user = await db.query.usersTable.findFirst({
    where: eq(usersTable.id, userId),
    with: {
      links: true,
    },
    columns: {
      name: true,
      email: true,
      username: true,
      createdAt: true,
      headline: true,
      bio: true,
      location: true,
      department: true,
    },
  });

  if (!user) throw new Error("User not found");

  const posts = await db.query.postsTable.findMany({
    where: and(
      eq(postsTable.authorId, userId),
      eq(postsTable.visibility, "public"),
      eq(postsTable.verificationStatus, "verified"),
      eq(postsTable.isDeleted, false)
    ),
  });

  return {
    user,
    achievements: posts.filter((p) => p.type === "achievement"),
    research: posts.filter((p) => p.type === "research"),
  };
};

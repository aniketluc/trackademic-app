import { Response } from "express";
import { AuthRequest } from "../../middleware/auth.middleware.js";
import { db } from "../../db/index.js";
import { usersTable } from "../../db/schema/users.js";
import { postsTable } from "../../db/schema/posts.js";
import { ilike, or, and, eq, desc, sql } from "drizzle-orm";
import { signUrl } from "../../utils/s3.js";
import { getSemanticSearchResults } from "./search.service.js";
import { followsTable } from "../../db/schema/follows.js";

export const search = async (req: AuthRequest, res: Response) => {
  try {
    const q = req.query.q as string;

    if (!q || q.trim().length === 0) {
      return res.json({ users: [], posts: [] });
    }

    const searchQuery = `%${q.trim()}%`;

    // Search Users
    const usersPromise = db
      .select({
        id: usersTable.id,
        username: usersTable.username,
        name: usersTable.name,
        image: usersTable.image,
        headline: usersTable.headline,
        connections: sql<number>`(SELECT COUNT(*) FROM ${followsTable} f WHERE (f.follower_id = ${usersTable.id} OR f.following_id = ${usersTable.id}) AND f.status = 'accepted')`,
      })
      .from(usersTable)
      .where(
        or(
          ilike(usersTable.username, searchQuery),
          ilike(usersTable.name, searchQuery)
        )
      )
      .limit(5);

    // Search Posts
    const postsPromise = db
      .select({
        id: postsTable.id,
        title: postsTable.title,
        description: postsTable.description,
        type: postsTable.type,
        createdAt: postsTable.createdAt,
        author: {
            username: usersTable.username,
            name: usersTable.name,
            image: usersTable.image,
            connections: sql<number>`(SELECT COUNT(*) FROM ${followsTable} f WHERE (f.follower_id = ${usersTable.id} OR f.following_id = ${usersTable.id}) AND f.status = 'accepted')`,
        }
      })
      .from(postsTable)
      .innerJoin(usersTable, eq(postsTable.authorId, usersTable.id))
      .where(
        and(
          eq(postsTable.visibility, "public"),
          eq(postsTable.isDeleted, false),
          or(
            ilike(postsTable.title, searchQuery),
            ilike(postsTable.description, searchQuery)
          )
        )
      )
      .orderBy(desc(postsTable.createdAt))
      .limit(5);

    const [users, posts] = await Promise.all([usersPromise, postsPromise]);

    // Sign URLs for user avatars
    await Promise.all(
      users.map(async (user) => {
        if (user.image) {
          user.image = await signUrl(user.image) || user.image;
        }
      })
    );

    // Sign URLs for post author avatars
    await Promise.all(
      posts.map(async (post) => {
        if (post.author && post.author.image) {
          post.author.image = await signUrl(post.author.image) || post.author.image;
        }
      })
    );

    res.json({ users, posts });
  } catch (error: any) {
    console.error("Search error:", error);
    res.status(500).json({ message: "Internal server error during search" });
  }
};

export const semanticSearch = async (req: AuthRequest, res: Response) => {
    try {
        const q = req.query.q as string;
        if (!q) return res.status(400).json({ message: "Query is required" });

        const results = await getSemanticSearchResults(q);
        res.json(results);
    } catch (error: any) {
        console.error("Semantic search error:", error);
        res.status(500).json({ message: error.message });
    }
};

import { and, desc, eq, sql, or } from "drizzle-orm";
import { db } from "../../db/index.js";
import { postFilesTable } from "../../db/schema/post-files.js";
import { postsTable } from "../../db/schema/posts.js";
import { notificationsTable } from "../../db/schema/notifications.js";
import { postLikesTable } from "../../db/schema/post-likes.js";
import { postSavesTable } from "../../db/schema/post-saves.js";
import { postViewsTable } from "../../db/schema/post-views.js";
import { usersTable } from "../../db/schema/users.js";
import { followsTable } from "../../db/schema/follows.js";
import { signUrl } from "../../utils/s3.js";

// AI imports
import { generatePostInsights } from "../../utils/ai.service.js";
import { extractTextFromFile } from "../../utils/file-parser.service.js";
import { postInsightsTable } from "../../db/schema/post-insights.js";
import { extractAcademicIdentifiers } from "../../utils/academic-identifiers.js";

type PostFileType = "pdf" | "docx" | "image";

const getFileType = (mimetype: string): PostFileType => {
  if (mimetype.startsWith("image/")) return "image";
  if (mimetype === "application/pdf") return "pdf";
  return "docx";
};

export const createPost = async (
  authorId: string,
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

  // Notify Admins
  const admins = await db.query.usersTable.findMany({
    where: eq(usersTable.role, 'admin'),
    columns: { id: true }
  });

  if (admins.length > 0) {
    await db.insert(notificationsTable).values(
      admins.map(admin => ({
        recipientId: admin.id,
        type: 'new_post_created' as const,
        referenceId: post.id,
        content: `New post pending verification: "${post.title}"`,
        isRead: false
      }))
    );
  }

  return post;
};

export const getPostById = async (postId: string, userId?: string) => {
  const post = await db.query.postsTable.findFirst({
    where: and(eq(postsTable.id, postId), eq(postsTable.isDeleted, false)),
    with: {
      author: {
        columns: {
          passwordHash: false,
        },
      },
      files: true,
      insights: true,
    },
  });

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
  postId: string,
  userId?: string,
  ipAddress?: string
) => {
  try {
    // Check if a view exists from this user/IP in the last 24 hours
    const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
    
    let existingView;
    
    if (userId) {
        existingView = await db.query.postViewsTable.findFirst({
            where: and(
                eq(postViewsTable.postId, postId),
                eq(postViewsTable.userId, userId),
                sql`${postViewsTable.createdAt} > ${last24Hours}`
            )
        });
    } else if (ipAddress) {
        existingView = await db.query.postViewsTable.findFirst({
            where: and(
                eq(postViewsTable.postId, postId),
                eq(postViewsTable.ipAddress, ipAddress),
                sql`${postViewsTable.createdAt} > ${last24Hours}`
            )
        });
    }

    if (!existingView) {
        await db.insert(postViewsTable).values({
            postId,
            userId,
            ipAddress,
        });
        return true; // New view recorded
    }
    
    return false; // Duplicate view ignored
  } catch (err) {
    // Ignore errors (e.g. if we add unique constraints later)
    console.error("Failed to record view", err);
    return false;
  }
};

export const updatePost = async (
  postId: string,
  userId: string,
  data: {
    title?: string;
    description?: string;
    visibility?: "public" | "private";
  },
  files?: { location: string; mimetype: string }[]
) => {
  const post = await db.query.postsTable.findFirst({
    where: eq(postsTable.id, postId)
  });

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
export const deletePost = async (postId: string, userId: string) => {
  const post = await db.query.postsTable.findFirst({
    where: eq(postsTable.id, postId)
  });

  if (!post) throw new Error("Post not found");
  if (post.authorId !== userId) throw new Error("Forbidden");

  await db
    .update(postsTable)
    .set({ isDeleted: true })
    .where(eq(postsTable.id, postId));
};

export const getPostStats = async (postId: string) => {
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

export const getPosts = async (
  page: number,
  limit: number,
  userId?: string
) => {
  const offset = (page - 1) * limit;

  // 1. Get total count for metadata
  const [countResult] = await db
    .select({ count: sql<number>`count(*)` })
    .from(postsTable)
    .where(
      and(
        eq(postsTable.isDeleted, false),
        userId
          ? or(
              eq(postsTable.visibility, 'public'),
              eq(postsTable.authorId, userId)
            )
          : eq(postsTable.visibility, "public")
      )
    );

  const totalPosts = Number(countResult?.count || 0);
  const totalPages = Math.ceil(totalPosts / limit);

  // 2. Fetch posts
  const posts = await db
    .select({
      id: postsTable.id,
      title: postsTable.title,
      description: postsTable.description,
      type: postsTable.type,
      visibility: postsTable.visibility,
      verificationStatus: postsTable.verificationStatus,
      createdAt: postsTable.createdAt,

      author: {
        id: usersTable.id,
        username: usersTable.username,
        name: usersTable.name,
        image: usersTable.image,
        connections: sql<number>`(SELECT COUNT(*) FROM ${followsTable} f WHERE (f.follower_id = ${usersTable.id} OR f.following_id = ${usersTable.id}) AND f.status = 'accepted')`,
        isConnected: userId
          ? sql<boolean>`EXISTS (
              SELECT 1 FROM ${followsTable} f 
              WHERE (
                (f.follower_id = ${userId} AND f.following_id = ${usersTable.id}) 
                OR 
                (f.follower_id = ${usersTable.id} AND f.following_id = ${userId})
              ) 
              AND f.status = 'accepted'
            )`
          : sql<boolean>`false`,
      },

      stats: {
        likes: sql<number>`COUNT(DISTINCT ${postLikesTable.id})`,
        views: sql<number>`COUNT(DISTINCT ${postViewsTable.id})`,
        saves: sql<number>`COUNT(DISTINCT ${postSavesTable.id})`,
      },
      isLiked: userId
        ? sql<boolean>`EXISTS (SELECT 1 FROM ${postLikesTable} pl WHERE pl.post_id = ${postsTable.id} AND pl.user_id = ${userId})`
        : sql<boolean>`false`,
      isSaved: userId
        ? sql<boolean>`EXISTS (SELECT 1 FROM ${postSavesTable} ps WHERE ps.post_id = ${postsTable.id} AND ps.user_id = ${userId})`
        : sql<boolean>`false`,
    })
    .from(postsTable)
    .innerJoin(usersTable, eq(postsTable.authorId, usersTable.id))
    .leftJoin(postLikesTable, eq(postLikesTable.postId, postsTable.id))
    .leftJoin(postViewsTable, eq(postViewsTable.postId, postsTable.id))
    .leftJoin(postSavesTable, eq(postSavesTable.postId, postsTable.id))
    .where(
      and(
        eq(postsTable.isDeleted, false),
        eq(usersTable.isActive, true),
        userId
          ? or(
              eq(postsTable.visibility, 'public'),
              eq(postsTable.authorId, userId)
            )
          : eq(postsTable.visibility, "public")
      )
    )
    .groupBy(postsTable.id, usersTable.id)
    .orderBy(desc(postsTable.createdAt))
    .limit(limit)
    .offset(offset);

  // Sign author images
  await Promise.all(
    posts.map(async (post) => {
      if (post.author && post.author.image) {
        post.author.image = (await signUrl(post.author.image)) || post.author.image;
      }
      if (post.stats) {
        post.stats.likes = Number(post.stats.likes || 0);
        post.stats.views = Number(post.stats.views || 0);
        post.stats.saves = Number(post.stats.saves || 0);
      }
    })
  );

  return {
    data: posts,
    meta: {
      currentPage: page,
      totalPages,
      totalPosts,
    },
  };
};

export const generateAndStorePostInsights = async (postId: string, force = false) => {
    // 1. Check if insights already exist and are completed (unless forced)
    if (!force) {
        const existingInsight = await db.query.postInsightsTable.findFirst({
            where: and(eq(postInsightsTable.postId, postId), eq(postInsightsTable.status, 'completed')),
        });
        if (existingInsight) {
            return existingInsight;
        }
    }

    // 2. Fetch post and file details
    const post = await db.query.postsTable.findFirst({
        where: eq(postsTable.id, postId),
        with: { files: true },
    });

    if (!post) {
        throw new Error("Post not found");
    }

    // 3. Create or update insight record to 'pending'
    let [insightRecord] = await db.insert(postInsightsTable)
        .values({ postId, status: 'pending' })
        .onConflictDoUpdate({ target: postInsightsTable.postId, set: { status: 'pending', updatedAt: new Date() } })
        .returning();

    if (!insightRecord) {
        throw new Error("Failed to create/update insight record.");
    }

    try {
        // 4. Extract text from the first valid file
        let fileContent: string | null = null;
        if (post.files && post.files.length > 0) {
            const firstFile = post.files[0];
            if (firstFile && (firstFile.fileType === 'pdf' || firstFile.fileType === 'docx')) {
                fileContent = await extractTextFromFile(firstFile.fileUrl, firstFile.fileType);
            }
        }

        // 5. Pre-extract identifiers using regex (Reliable fallback)
        const regexIdentifiers = extractAcademicIdentifiers(`${post.description} ${fileContent || ""}`);
        
        let aiResult;
        try {
            // 6. Generate AI insights
            aiResult = await generatePostInsights(post.description || "", fileContent || "");
        } catch (aiError) {
            console.warn("AI Insight generation failed, using regex fallback:", aiError);
            // Fallback result if AI fails (quota or error)
            aiResult = {
                summary: "AI analysis unavailable at this time.",
                insights: ["Manual verification recommended."],
                identifiers: regexIdentifiers,
                trustScore: regexIdentifiers.doi ? 50 : 10 // Give a base score if DOI found
            };
        }

        // Merge identifiers (prefer AI if it found more, but keep regex as base)
        const finalIdentifiers = {
            doi: aiResult.identifiers?.doi || regexIdentifiers.doi,
            issn: aiResult.identifiers?.issn || regexIdentifiers.issn,
            isbn: aiResult.identifiers?.isbn || regexIdentifiers.isbn,
        };

        // 7. Store the result
        const [updatedInsight] = await db.update(postInsightsTable)
            .set({ 
                summary: aiResult.summary,
                insights: aiResult.insights,
                identifiers: finalIdentifiers,
                trustScore: aiResult.trustScore,
                status: 'completed',
                updatedAt: new Date()
            })
            .where(eq(postInsightsTable.id, insightRecord.id))
            .returning();
        
        return updatedInsight;

    } catch (error) {
        // Mark as failed if any error occurs
        await db.update(postInsightsTable)
            .set({ status: 'failed', updatedAt: new Date() })
            .where(eq(postInsightsTable.id, insightRecord.id));
        
        console.error("Failed to generate and store AI insights:", error);
        throw error; // Re-throw to be caught by controller
    }
}

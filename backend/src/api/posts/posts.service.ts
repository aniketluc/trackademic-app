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
import { signUrl, uploadFileToS3, deleteFileFromS3 } from "../../utils/s3.js";
import { getRedisClient } from "../../utils/redis.js";

// AI imports
import { generatePostInsights, generatePeerReview } from "../../utils/ai.service.js";
import { extractTextFromFile, getFileBuffer } from "../../utils/file-parser.service.js";
import { postInsightsTable } from "../../db/schema/post-insights.js";
import { extractAcademicIdentifiers } from "../../utils/academic-identifiers.js";

type PostFileType = "pdf" | "docx" | "image";

const getFileType = (mimetype: string): PostFileType => {
  if (mimetype.startsWith("image/")) return "image";
  if (mimetype === "application/pdf") return "pdf";
  return "docx";
};

export const invalidatePostsCache = async (specificPostId?: string) => {
    const redis = getRedisClient();
    if (!redis.isOpen) return;

    // Delete specific post cache (including user-specific and public versions)
    if (specificPostId) {
        let cursor = '0';
        do {
            const result = await redis.scan(cursor, { MATCH: `posts:${specificPostId}*`, COUNT: 100 });
            cursor = result.cursor;
            if (result.keys.length > 0) {
                await redis.del(result.keys);
            }
        } while (cursor !== '0');
    }

    // Invalidate lists
    let listCursor = '0';
    do {
        const result = await redis.scan(listCursor, { MATCH: "posts:list:*", COUNT: 100 });
        listCursor = result.cursor;
        if (result.keys.length > 0) {
            await redis.del(result.keys);
        }
    } while (listCursor !== '0');
};

export const createPost = async (
  authorId: string,
  data: {
    title: string;
    description?: string;
    type: "research" | "achievement";
    visibility: "public" | "private";
  },
  files: Express.Multer.File[]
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

  if (files && files.length > 0) {
      // Upload files
      const fileInserts = [];
      for (const file of files) {
          const { location } = await uploadFileToS3(file, "posts");
          fileInserts.push({
             postId: post.id,
             fileUrl: location,
             fileType: getFileType(file.mimetype),
          });
      }
      
      if (fileInserts.length > 0) {
        await db.insert(postFilesTable).values(fileInserts);
      }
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
  
  await invalidatePostsCache();

  return post;
};

export const getPostById = async (postId: string, userId?: string) => {
  const redis = getRedisClient();
  const cacheKey = `posts:${postId}`;
  
  // Try cache first (only if no specific user logic that varies heavily, but isLiked varies by user)
  // Actually, isLiked/isSaved depends on userId.
  // We can cache the "public" post data and fetch user-specific stats separately?
  // Or cache by userId? `posts:${postId}:user:${userId}`.
  // Let's cache by userId.
  const fullCacheKey = userId ? `${cacheKey}:user:${userId}` : `${cacheKey}:public`;

  if (redis.isOpen) {
      const cached = await redis.get(fullCacheKey);
      if (cached) {
          // Parse and re-sign URLs (URLs expire)
          const post = JSON.parse(cached);
          if (post.author && post.author.image) {
            post.author.image = await signUrl(post.author.image);
          }
          if (post.files) {
            post.files = await Promise.all(
              post.files.map(async (file: any) => ({
                ...file,
                fileUrl: (await signUrl(file.fileUrl)) || file.fileUrl,
              }))
            );
          }
          return post;
      }
  }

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

  const result = {
    ...post,
    stats: {
      likes: Number(stats?.likes || 0),
      saves: Number(stats?.saves || 0),
      views: Number(stats?.views || 0),
    },
    isLiked: stats?.isLiked || false,
    isSaved: stats?.isSaved || false,
  };

  // Cache the result (raw, with unsigned URLs ideally, but we need to store what we returned)
  // Problem: We sign URLs *after* retrieval. The cached data has unsigned URLs in DB logic?
  // No, `post` object from DB has raw URLs.
  // We should cache `result` which has raw URLs for author image and files (we haven't signed them yet).
  // Then we sign them before returning.
  
  if (redis.isOpen) {
      await redis.set(fullCacheKey, JSON.stringify(result), { EX: 300 }); // 5 min cache
  }

  // Signing
  if (result.author && result.author.image) {
    result.author.image = await signUrl(result.author.image);
  }
  if (result.files) {
    result.files = await Promise.all(
      result.files.map(async (file) => ({
        ...file,
        fileUrl: (await signUrl(file.fileUrl)) || file.fileUrl,
      }))
    );
  }

  return result;
};

export const recordView = async (
  postId: string,
  userId?: string,
  ipAddress?: string
) => {
  try {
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
        // Invalidate cache for this post since views changed
        await invalidatePostsCache(postId);
        return true; 
    }
    
    return false; 
  } catch (err) {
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
  files?: Express.Multer.File[]
) => {
  const post = await db.query.postsTable.findFirst({
    where: eq(postsTable.id, postId),
    with: { files: true }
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

  // Handle Files
  if (files && files.length > 0) {
      // 1. Delete existing files from S3 and DB
      if (post.files && post.files.length > 0) {
          await Promise.all(post.files.map(f => deleteFileFromS3(f.fileUrl)));
          await db.delete(postFilesTable).where(eq(postFilesTable.postId, postId));
      }

      // 2. Upload new file (enforce strict single file if user asked? User said "each post can only consist of 1 file")
      // I'll assume that applies to the new state.
      const fileToUpload = files[0]; // Take only the first one
      
      if (fileToUpload) {
        const { location } = await uploadFileToS3(fileToUpload, "posts");
        
        await db.insert(postFilesTable).values({
            postId: updated.id,
            fileUrl: location,
            fileType: getFileType(fileToUpload.mimetype),
        });
      }
  }
  
  await invalidatePostsCache(postId);

  return updated;
};

/* ---------- DELETE POST ---------- */
export const deletePost = async (postId: string, userId: string) => {
  const post = await db.query.postsTable.findFirst({
    where: eq(postsTable.id, postId),
    with: { files: true }
  });

  if (!post) throw new Error("Post not found");
  if (post.authorId !== userId) throw new Error("Forbidden");

  // Delete files from S3
  if (post.files && post.files.length > 0) {
      await Promise.all(post.files.map(f => deleteFileFromS3(f.fileUrl)));
  }

  // Soft delete post
  await db
    .update(postsTable)
    .set({ isDeleted: true })
    .where(eq(postsTable.id, postId));

  await invalidatePostsCache(postId);
};

export const getPostStats = async (postId: string) => {
  // Stats change often, maybe short cache?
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
  const redis = getRedisClient();
  const cacheKey = `posts:list:${page}:${limit}:${userId || 'all'}`;

  if (redis.isOpen) {
      const cached = await redis.get(cacheKey);
      if (cached) {
          const result = JSON.parse(cached);
          // Sign URLs
          await Promise.all(
            result.data.map(async (post: any) => {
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
          return result;
      }
  }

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

  const result = {
    data: posts,
    meta: {
      currentPage: page,
      totalPages,
      totalPosts,
    },
  };
  
  if (redis.isOpen) {
      // Cache list for 30 seconds to balance freshness and speed
      await redis.set(cacheKey, JSON.stringify(result), { EX: 30 });
  }

  // Sign author images
  await Promise.all(
    result.data.map(async (post) => {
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

  return result;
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
        // 4. Extract text and buffer for multi-modal analysis
        let fileContent: string | null = null;
        let fileData: { buffer: Buffer; mimeType: string } | null = null;
        
        try {
            if (post.files && post.files.length > 0) {
                const firstFile = post.files[0];
                if (firstFile) {
                    // Always try to get buffer for Gemini to "see" the file (PDF, Image, etc.)
                    fileData = await getFileBuffer(firstFile.fileUrl);
                    
                    // Also try to extract text if it's a document (for better context)
                    if (firstFile.fileType === 'pdf' || firstFile.fileType === 'docx') {
                        fileContent = await extractTextFromFile(firstFile.fileUrl, firstFile.fileType);
                    }
                }
            }
        } catch (fileError) {
            console.warn("File processing failed, proceeding with description only:", fileError);
        }

        // 5. Pre-extract identifiers using regex (Reliable fallback)
        const regexIdentifiers = extractAcademicIdentifiers(`${post.description} ${fileContent || ""}`);
        
        let aiResult;
        try {
            // 6. Generate AI insights with multi-modal support
            aiResult = await generatePostInsights(
                post.description || "", 
                fileContent || "", 
                fileData || undefined
            );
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
        
        await invalidatePostsCache(postId);
        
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

export const getPeerReview = async (postId: string) => {
    const post = await db.query.postsTable.findFirst({
        where: eq(postsTable.id, postId),
        with: {
            files: true
        }
    });

    if (!post) throw new Error("Post not found");

    let fileContent = "";
    if (post.files && post.files.length > 0 && post.files[0]) {
        // Extract text from the first file for simplicity
        try {
            const extracted = await extractTextFromFile(post.files[0].fileUrl, post.files[0].fileType);
            fileContent = extracted || "";
        } catch (err) {
            console.error("Failed to extract text for peer review:", err);
        }
    }

    const review = await generatePeerReview(post.title, post.description || "", fileContent);
    return review;
};
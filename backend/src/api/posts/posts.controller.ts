import { eq } from "drizzle-orm";
import type { Request, Response } from "express";
import { db } from "../../db/index.js";
import { usersTable } from "../../db/schema/users.js";
import type { AuthRequest } from "../../middleware/auth.middleware.js";
import {
  createPost,
  deletePost,
  getPostById,
  recordView,
  updatePost,
} from "./posts.service.js";

export const getById = async (req: Request, res: Response) => {
  try {
    const postId = Number(req.params.postId);
    const userId = (req as any).user?.id;
    const post = await getPostById(postId, userId);

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    res.json(post);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
};

export const handleViewPost = async (req: Request, res: Response) => {
  try {
    const postId = Number(req.params.postId);
    const userId = (req as any).user?.id;

    await recordView(postId, userId, req.ip);
    res.status(200).json({ success: true });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
};

export const create = async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const user = await db.query.usersTable.findFirst({
    where: eq(usersTable.id, userId),
  });

  if (!user || !user.isEmailVerified) {
    return res.status(403).json({
      message: "Only verified users can create posts",
    });
  }

  const { title, description, type, visibility } = req.body;

  if (!title || !type) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  const files = (req.files as Express.MulterS3.File[]) || [];

  const post = await createPost(
    user.id,
    { title, description, type, visibility },
    files
  );

  res.status(201).json(post);
};

export const editPost = async (req: Request, res: Response) => {
  console.log("edit post", {
    params: req.params,
    body: req.body,
    user: (req as any).user,
  });

  try {
    const postId = Number(req.params.postId);
    const userId = (req as any).user.id;

    const post = await updatePost(postId, userId, req.body, req.files as any[]);

    res.json(post);
  } catch (err: any) {
    res.status(403).json({ message: err.message });
  }
};

export const removePost = async (req: Request, res: Response) => {
  try {
    const postId = Number(req.params.postId);
    const userId = (req as any).user.id;

    await deletePost(postId, userId);

    res.status(204).json({ message: "Post deleted successfully" });
  } catch (err: any) {
    res.status(403).json({ message: err.message });
  }
};

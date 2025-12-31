import { Request, Response } from "express";
import {
  getAllPosts,
  getAllUsers,
  getDashboardStats,
  getPendingPosts,
  getPostForReview,
  getUserPosts,
  rejectPost,
  removePost,
  removeUser,
  toggleUserActiveStatus,
  updateUserAvatar,
  updateUserRole,
  verifyPost,
  getAllEventsAdmin,
  removeEventAdmin,
  createEvent,
} from "./admin.service.js";
import { analyzeAcademicPost } from "./analysis.service.js";
import { generateAndStorePostInsights } from "../posts/posts.service.js";

export const getStats = async (_: Request, res: Response) => {
  const stats = await getDashboardStats();
  res.json(stats);
};

export const listAllUsers = async (_: Request, res: Response) => {
  const users = await getAllUsers();
  res.json(users);
};

export const listUserPosts = async (req: Request, res: Response) => {
  const userId = Number(req.params.userId);
  const posts = await getUserPosts(userId);
  res.json(posts);
};

export const deleteUser = async (req: Request, res: Response) => {
  const userId = Number(req.params.userId);
  const user = await removeUser(userId);
  res.json(user);
};

export const changeUserRole = async (req: Request, res: Response) => {
  const userId = Number(req.params.userId);
  const { role } = req.body;
  const user = await updateUserRole(userId, role);
  res.json(user);
};

export const toggleUserStatus = async (req: Request, res: Response) => {
  const userId = Number(req.params.userId);
  const { isActive } = req.body;
  const user = await toggleUserActiveStatus(userId, isActive);
  res.json(user);
};

export const changeUserAvatar = async (req: Request, res: Response) => {
  const userId = Number(req.params.userId);
  const { image } = req.body;
  const user = await updateUserAvatar(userId, image);
  res.json(user);
};

export const listAllPosts = async (_: Request, res: Response) => {
  const posts = await getAllPosts();
  res.json(posts);
};

export const listPendingPosts = async (_: Request, res: Response) => {
  console.log("[ADMIN] Fetching pending posts...");
  const posts = await getPendingPosts();
  res.json(posts);
};

export const deletePost = async (req: Request, res: Response) => {
  const postId = Number(req.params.postId);
  const post = await removePost(postId);
  res.json(post);
};

export const reviewPost = async (req: Request, res: Response) => {
  const postId = Number(req.params.postId);
  const post = await getPostForReview(postId);
  res.json(post);
};

export const approvePost = async (req: Request, res: Response) => {
  const postId = Number(req.params.postId);
  const post = await verifyPost(postId);
  res.json(post);
};

export const declinePost = async (req: Request, res: Response) => {
  const postId = Number(req.params.postId);
  const { reason } = req.body;
  const post = await rejectPost(postId, reason);
  res.json(post);
};

export const analyzePost = async (req: Request, res: Response) => {
  try {
    const postId = Number(req.params.postId);
    const forceRefresh = req.query.refresh === 'true';
    
    // 1. Ensure AI insights are generated
    const insights = await generateAndStorePostInsights(postId, forceRefresh);
    
    // 2. Fetch full post details
    const post = await getPostForReview(postId) as any;
    
    const identifiers = (insights as any)?.identifiers || {};
    const analysis = await analyzeAcademicPost(identifiers, post.title);
    
    res.json({
      post,
      analysis,
      identifiers,
      insights
    });
  } catch (error: any) {
    console.error(`[ANALYSIS ERROR] Post ${req.params.postId}:`, error);
    res.status(500).json({ message: error.message });
  }
};

/* Events */
export const listAllEvents = async (_: Request, res: Response) => {
  const events = await getAllEventsAdmin();
  res.json(events);
};

export const createEventAdmin = async (req: Request, res: Response) => {
  try {
    const { title, description, location, eventDate, image } = req.body;
    const userId = (req as any).user.id;

    const event = await createEvent({
      organizerId: userId,
      title,
      description,
      location,
      eventDate: new Date(eventDate),
      image,
    });

    res.status(201).json(event);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteEventAdmin = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const event = await removeEventAdmin(id);
  res.json(event);
};
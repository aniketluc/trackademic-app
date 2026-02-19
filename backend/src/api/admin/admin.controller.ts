import ExcelJS from "exceljs";
import { Request, Response } from "express";
import { generateAndStorePostInsights } from "../posts/posts.service.js";
import {
  createEvent,
  getAllEventsAdmin,
  getAllPosts,
  getAllUsers,
  getDashboardStats,
  getPendingPosts,
  getPostForReview,
  getUserPosts,
  rejectPost,
  removeEventAdmin,
  removePost,
  removeUser,
  toggleUserActiveStatus,
  updatePostVisibility,
  updateUserAvatar,
  updateUserRole,
  verifyPost,
} from "./admin.service.js";
import { analyzeAcademicPost } from "./analysis.service.js";

export const exportSystemData = async (_: Request, res: Response) => {
  try {
    // Fetch all data (no pagination params)
    const usersResult = await getAllUsers();
    const postsResult = await getAllPosts();

    // Check if result is array or object with data property
    const users = Array.isArray(usersResult) ? usersResult : usersResult.data;
    const posts = Array.isArray(postsResult) ? postsResult : postsResult.data;

    const events = await getAllEventsAdmin();

    const workbook = new ExcelJS.Workbook();

    // Sheet 0: Analysis
    const analysisSheet = workbook.addWorksheet("Analysis");
    analysisSheet.columns = [
      { header: "Metric", key: "metric", width: 30 },
      { header: "Count", key: "count", width: 15 },
    ];
    analysisSheet.getRow(1).font = { bold: true };

    const totalUsers = users.length;
    const totalPosts = posts.length;
    const researchPosts = posts.filter((p) => p.type === "research").length;
    const achievementPosts = posts.filter(
      (p) => p.type === "achievement"
    ).length;
    const pendingPosts = posts.filter(
      (p) => p.verificationStatus === "pending"
    ).length;
    const verifiedPosts = posts.filter(
      (p) => p.verificationStatus === "verified"
    ).length;
    const totalEvents = events.length;

    analysisSheet.addRows([
      { metric: "Total Users", count: totalUsers },
      { metric: "Total Posts", count: totalPosts },
      { metric: "Research Publications", count: researchPosts },
      { metric: "Achievements", count: achievementPosts },
      { metric: "Pending Verifications", count: pendingPosts },
      { metric: "Verified Posts", count: verifiedPosts },
      { metric: "Total Events", count: totalEvents },
    ]);

    // Sheet 1: Users
    const userSheet = workbook.addWorksheet("Users");
    userSheet.columns = [
      { header: "ID", key: "id", width: 10 },
      { header: "Username", key: "username", width: 20 },
      { header: "Name", key: "name", width: 25 },
      { header: "Email", key: "email", width: 30 },
      { header: "Role", key: "role", width: 10 },
      { header: "Status", key: "isActive", width: 10 },
      { header: "Department", key: "department", width: 20 }, // Assumes getAllUsers returns department if added to service select, if not it will be undefined which is fine
      { header: "Joined", key: "createdAt", width: 20 },
    ];
    // Bold header
    userSheet.getRow(1).font = { bold: true };
    userSheet.addRows(
      users.map((u) => ({
        ...u,
        isActive: u.isActive ? "Active" : "Inactive",
        createdAt: new Date(u.createdAt).toLocaleDateString(),
      }))
    );

    // Sheet 2: Posts
    const postSheet = workbook.addWorksheet("Posts");
    postSheet.columns = [
      { header: "ID", key: "id", width: 10 },
      { header: "Title", key: "title", width: 40 },
      { header: "Author", key: "author", width: 20 },
      { header: "Type", key: "type", width: 15 },
      { header: "Status", key: "verificationStatus", width: 15 },
      { header: "Visibility", key: "visibility", width: 10 },
      { header: "Date", key: "createdAt", width: 20 },
    ];
    postSheet.getRow(1).font = { bold: true };
    postSheet.addRows(
      posts.map((p) => ({
        ...p,
        author: p.author?.username || "Unknown",
        createdAt: new Date(p.createdAt).toLocaleDateString(),
      }))
    );

    // Sheet 3: Events
    const eventSheet = workbook.addWorksheet("Events");
    eventSheet.columns = [
      { header: "ID", key: "id", width: 10 },
      { header: "Title", key: "title", width: 40 },
      { header: "Date", key: "eventDate", width: 20 },
      { header: "Location", key: "location", width: 25 },
      { header: "Organizer", key: "organizer", width: 20 },
    ];
    eventSheet.getRow(1).font = { bold: true };
    eventSheet.addRows(
      events.map((e) => ({
        ...e,
        organizer: e.organizer?.username || "Unknown",
        eventDate: new Date(e.eventDate).toLocaleDateString(),
      }))
    );

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=" + "trackademic_export.xlsx"
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (error: any) {
    console.error("Export failed:", error);
    res.status(500).json({ message: "Export failed" });
  }
};

export const getStats = async (_: Request, res: Response) => {
  const stats = await getDashboardStats();
  res.json(stats);
};

export const listAllUsers = async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const users = await getAllUsers(page, limit);
  res.json(users);
};

export const listUserPosts = async (req: Request, res: Response) => {
  const userId = req.params.userId as string;
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const posts = await getUserPosts(userId, page, limit);
  res.json(posts);
};

export const deleteUser = async (req: Request, res: Response) => {
  const userId = req.params.userId as string;
  const user = await removeUser(userId);
  res.json(user);
};

export const changeUserRole = async (req: Request, res: Response) => {
  const userId = req.params.userId as string;
  const { role } = req.body;
  const user = await updateUserRole(userId, role);
  res.json(user);
};

export const toggleUserStatus = async (req: Request, res: Response) => {
  const userId = req.params.userId as string;
  const { isActive } = req.body;
  const user = await toggleUserActiveStatus(userId, isActive);
  res.json(user);
};

export const changeUserAvatar = async (req: Request, res: Response) => {
  const userId = req.params.userId as string;
  const { image } = req.body;
  const user = await updateUserAvatar(userId, image);
  res.json(user);
};

export const listAllPosts = async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const posts = await getAllPosts(page, limit);
  res.json(posts);
};

export const listPendingPosts = async (req: Request, res: Response) => {
  console.log("[ADMIN] Fetching pending posts...");
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const posts = await getPendingPosts(page, limit);
  res.json(posts);
};

export const deletePost = async (req: Request, res: Response) => {
  const postId = req.params.postId as string;
  const post = await removePost(postId);
  res.json(post);
};

export const changePostVisibility = async (req: Request, res: Response) => {
  const postId = req.params.postId as string;
  const { visibility } = req.body;
  const post = await updatePostVisibility(postId, visibility);
  res.json(post);
};

export const reviewPost = async (req: Request, res: Response) => {
  const postId = req.params.postId as string;
  const post = await getPostForReview(postId);
  res.json(post);
};

export const approvePost = async (req: Request, res: Response) => {
  const postId = req.params.postId as string;
  const post = await verifyPost(postId);
  res.json(post);
};

export const declinePost = async (req: Request, res: Response) => {
  const postId = req.params.postId as string;
  const { reason } = req.body;
  const post = await rejectPost(postId, reason);
  res.json(post);
};

export const analyzePost = async (req: Request, res: Response) => {
  try {
    const postId = req.params.postId as string;
    const forceRefresh = req.query.refresh === "true";

    // 1. Ensure AI insights are generated
    const insights = await generateAndStorePostInsights(postId, forceRefresh);

    // 2. Fetch full post details
    const post = (await getPostForReview(postId)) as any;

    const identifiers = (insights as any)?.identifiers || {};
    const analysis = await analyzeAcademicPost(identifiers, post.title);

    res.json({
      post,
      analysis,
      identifiers,
      insights,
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
  const id = req.params.id as string;
  const event = await removeEventAdmin(id);
  res.json(event);
};

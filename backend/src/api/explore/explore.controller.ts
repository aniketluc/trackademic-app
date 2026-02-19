import { Response } from "express";
import { AuthRequest } from "../../middleware/auth.middleware.js";
import { getExplorePosts, getTrendingPost, getExploreStats, getCollaboratorSuggestions } from "./explore.service.js";

export const explore = async (req: AuthRequest, res: Response) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const userId = req.user?.id;
    const discipline = req.query.discipline as string | undefined;
    const category = req.query.category as string | undefined;
    const type = req.query.type as string | undefined;

    const result = await getExplorePosts(page, limit, userId, discipline, category, type);

    res.json(result);
  } catch (err: any) {
    console.error("Explore error:", err);
    res.status(500).json({ message: err.message });
  }
};

export const getCollaborators = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const collaborators = await getCollaboratorSuggestions(userId);
        res.json(collaborators);
    } catch (err: any) {
        console.error("Collaborators error:", err);
        res.status(500).json({ message: err.message });
    }
};

export const getStats = async (req: AuthRequest, res: Response) => {
  try {
    const discipline = req.query.discipline as string | undefined;
    const stats = await getExploreStats(discipline);
    res.json(stats);
  } catch (err: any) {
    console.error("Explore stats error:", err);
    res.status(500).json({ message: err.message });
  }
};

export const getTrending = async (req: AuthRequest, res: Response) => {
  try {
    const post = await getTrendingPost();
    res.json(post || null);
  } catch (err: any) {
    console.error("Trending error:", err);
    res.status(500).json({ message: err.message });
  }
};
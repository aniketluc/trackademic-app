import { Response } from "express";
import { AuthRequest } from "../../middleware/auth.middleware.js";
import {
  getNetworkSuggestions,
  getNetworkStats,
  toggleConnect,
  getMyNetwork,
  respondToRequest
} from "./network.service.js";

export const getSuggestions = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const suggestions = await getNetworkSuggestions(userId);
    res.json(suggestions);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
};

export const getStats = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const stats = await getNetworkStats(userId);
    res.json(stats);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
};

export const handleConnect = async (req: AuthRequest, res: Response) => {
  try {
    const followerId = req.user!.id;
    const followingId = Number(req.params.userId);

    if (followerId === followingId) {
      return res.status(400).json({ message: "Cannot connect to yourself" });
    }

    const result = await toggleConnect(followerId, followingId);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
};

export const handleRespond = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user!.id;
        const requesterId = Number(req.params.userId);
        const { action } = req.body; // 'accept' | 'reject'

        if (!['accept', 'reject'].includes(action)) {
            return res.status(400).json({ message: "Invalid action" });
        }

        const result = await respondToRequest(userId, requesterId, action);
        res.json(result);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
}

export const getConnections = async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user!.id;
      const connections = await getMyNetwork(userId);
      res.json(connections);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  };
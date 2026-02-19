import { Response } from "express";
import { AuthRequest } from "../../middleware/auth.middleware.js";
import * as labsService from "./labs.service.js";

export const create = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.id;
        if (!userId) return res.status(401).json({ message: "Unauthorized" });

        const lab = await labsService.createLab(userId, req.body);
        res.status(201).json(lab);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

export const list = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.id;
        const labs = await labsService.listLabs(userId);
        res.json(labs);
    } catch (err: any) {
        res.status(500).json({ message: err.message });
    }
};

export const getById = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        if (!id) return res.status(400).json({ message: "Lab ID is required" });

        const userId = req.user?.id;
        const lab = await labsService.getLabById(id, userId);
        res.json(lab);
    } catch (err: any) {
        res.status(403).json({ message: err.message });
    }
};

export const join = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        if (!id) return res.status(400).json({ message: "Lab ID is required" });

        const userId = req.user?.id;
        if (!userId) return res.status(401).json({ message: "Unauthorized" });

        const member = await labsService.joinLab(id, userId);
        res.status(201).json(member);
    } catch (err: any) {
        res.status(400).json({ message: err.message });
    }
};

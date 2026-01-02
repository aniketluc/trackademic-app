import { Request, Response } from "express";
import { createEvent, getAllEvents, deleteEvent } from "./events.service.js";

export const create = async (req: Request, res: Response) => {
  try {
    const { title, description, location, eventDate, image } = req.body;
    const userId = (req as any).user.id;

    if (!title || !description || !location || !eventDate) {
      return res.status(400).json({ message: "Missing required fields" });
    }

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

export const list = async (_req: Request, res: Response) => {
  try {
    const events = await getAllEvents();
    res.json(events);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const remove = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id;
    const userId = req.user!.id;
    await deleteEvent(id, userId);
    res.json({ message: "Event deleted successfully" });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
};

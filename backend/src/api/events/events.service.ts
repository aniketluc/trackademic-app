import { db } from "../../db/index.js";
import { eventsTable } from "../../db/schema/events.js";
import { usersTable } from "../../db/schema/users.js";
import { and, desc, eq } from "drizzle-orm";

export const createEvent = async (data: {
  organizerId: string;
  title: string;
  description: string;
  location: string;
  eventDate: Date;
  image?: string;
}) => {
// ...
  // 1. Mark all existing events as deleted
  await db.update(eventsTable).set({ isDeleted: true });

  // 2. Insert the new single event
  const [event] = await db.insert(eventsTable).values(data).returning();
  return event;
};

export const getAllEvents = async () => {
// ...
  return db
    .select({
      id: eventsTable.id,
      title: eventsTable.title,
      description: eventsTable.description,
      location: eventsTable.location,
      eventDate: eventsTable.eventDate,
      image: eventsTable.image,
      createdAt: eventsTable.createdAt,
      organizer: {
        id: usersTable.id,
        name: usersTable.name,
        username: usersTable.username,
        image: usersTable.image,
      },
    })
    .from(eventsTable)
    .innerJoin(usersTable, eq(eventsTable.organizerId, usersTable.id))
    .where(eq(eventsTable.isDeleted, false))
    .orderBy(desc(eventsTable.createdAt));
};

export const getEventById = async (id: string) => {
  const [event] = await db
    .select()
    .from(eventsTable)
    .where(and(eq(eventsTable.id, id), eq(eventsTable.isDeleted, false)))
    .limit(1);
  return event;
};

export const deleteEvent = async (id: string, userId: string) => {
  const [event] = await db
    .update(eventsTable)
    .set({ isDeleted: true, updatedAt: new Date() })
    .where(and(eq(eventsTable.id, id), eq(eventsTable.organizerId, userId)))
    .returning();
  return event;
};

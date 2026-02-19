import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { labsTable, labMembersTable, labFilesTable } from "../../db/schema/labs.js";
import { usersTable } from "../../db/schema/users.js";

export const createLab = async (creatorId: string, data: { name: string; description?: string; department?: string; isPrivate: boolean }) => {
    const [lab] = await db.insert(labsTable).values({
        creatorId,
        ...data
    }).returning();

    if (!lab) throw new Error("Failed to create lab");

    // Add creator as admin member
    await db.insert(labMembersTable).values({
        labId: lab.id,
        userId: creatorId,
        role: 'admin'
    });

    return lab;
};

export const listLabs = async (userId?: string) => {
    // Show public labs + labs the user is a member of
    const labs = await db.select({
        id: labsTable.id,
        name: labsTable.name,
        description: labsTable.description,
        department: labsTable.department,
        isPrivate: labsTable.isPrivate,
        createdAt: labsTable.createdAt,
        memberCount: sql<number>`(SELECT COUNT(*) FROM ${labMembersTable} m WHERE m.lab_id = ${labsTable.id})`,
        isMember: userId 
            ? sql<boolean>`EXISTS (SELECT 1 FROM ${labMembersTable} m WHERE m.lab_id = ${labsTable.id} AND m.user_id = ${userId})`
            : sql<boolean>`false`
    })
    .from(labsTable)
    .where(
        userId 
            ? sql`${labsTable.isPrivate} = false OR EXISTS (SELECT 1 FROM ${labMembersTable} m WHERE m.lab_id = ${labsTable.id} AND m.user_id = ${userId})`
            : eq(labsTable.isPrivate, false)
    )
    .orderBy(desc(labsTable.createdAt));

    return labs;
};

export const getLabById = async (labId: string, userId?: string) => {
    const lab = await db.query.labsTable.findFirst({
        where: eq(labsTable.id, labId),
        with: {
            creator: {
                columns: { id: true, name: true, username: true }
            },
            members: {
                with: {
                    user: {
                        columns: { id: true, name: true, username: true, image: true }
                    }
                }
            },
            files: {
                with: {
                    uploader: {
                        columns: { id: true, name: true, username: true }
                    }
                }
            }
        }
    });

    if (!lab) throw new Error("Lab not found");

    // Access control
    if (lab.isPrivate) {
        const isMember = lab.members.some(m => m.userId === userId);
        if (!isMember) throw new Error("Access denied to private lab");
    }

    return lab;
};

export const joinLab = async (labId: string, userId: string) => {
    const lab = await db.query.labsTable.findFirst({ where: eq(labsTable.id, labId) });
    if (!lab) throw new Error("Lab not found");
    if (lab.isPrivate) throw new Error("Cannot join private lab without invitation");

    const [member] = await db.insert(labMembersTable).values({
        labId,
        userId,
        role: 'member'
    }).returning();

    return member;
};

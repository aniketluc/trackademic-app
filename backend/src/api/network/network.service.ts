import { and, eq, ne, notInArray, sql, or } from "drizzle-orm";
import { db } from "../../db/index.js";
import { followsTable } from "../../db/schema/follows.js";
import { usersTable } from "../../db/schema/users.js";
import { signUrl } from "../../utils/s3.js";
import { sendRealTimeNotification } from "../../utils/socket-emitter.js";
import { createNotification } from "../notifications/notifications.service.js";

export const getNetworkSuggestions = async (userId: string) => {
  // Get IDs of users with any connection (pending or accepted)
  const existingConnections = await db
    .select({ 
      followingId: followsTable.followingId,
      followerId: followsTable.followerId
    })
    .from(followsTable)
    .where(
      or(
        eq(followsTable.followerId, userId),
        eq(followsTable.followingId, userId)
      )
    );

  const excludedIds = new Set<string>();
  excludedIds.add(userId);
  existingConnections.forEach(c => {
    excludedIds.add(c.followingId);
    excludedIds.add(c.followerId);
  });

  const suggestions = await db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      name: usersTable.name,
      image: usersTable.image,
      location: usersTable.location,
      connections: sql<number>`(SELECT COUNT(*) FROM ${followsTable} f WHERE (f.follower_id = ${usersTable.id} OR f.following_id = ${usersTable.id}) AND f.status = 'accepted')`,
    })
    .from(usersTable)
    .where(and(eq(usersTable.isActive, true), notInArray(usersTable.id, Array.from(excludedIds))))
    .limit(20);

  await Promise.all(
    suggestions.map(async (user) => {
      if (user.image) {
        user.image = await signUrl(user.image);
      }
      user.connections = Number(user.connections || 0);
    })
  );

  return suggestions;
};

export const getMyNetwork = async (userId: string) => {
  // Get all connections where user is involved
  const connections = await db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      name: usersTable.name,
      image: usersTable.image,
      location: usersTable.location,
      status: followsTable.status,
      connections: sql<number>`(SELECT COUNT(*) FROM ${followsTable} f WHERE (f.follower_id = ${usersTable.id} OR f.following_id = ${usersTable.id}) AND f.status = 'accepted')`,
      // helper to identify relationship direction
      // if followerId == userId, I sent the request
      // if followingId == userId, I received the request
      isSender: sql<boolean>`${followsTable.followerId} = ${userId}`,
    })
    .from(followsTable)
    .innerJoin(
      usersTable,
      or(
        and(eq(followsTable.followerId, userId), eq(usersTable.id, followsTable.followingId)),
        and(eq(followsTable.followingId, userId), eq(usersTable.id, followsTable.followerId))
      )
    );

  await Promise.all(
    connections.map(async (user) => {
      if (user.image) {
        user.image = await signUrl(user.image);
      }
      user.connections = Number(user.connections || 0);
    })
  );

  return connections;
};

export const toggleConnect = async (followerId: string, followingId: string) => {
  // 1. Check if I sent a request to them
  const mySentRequest = await db.query.followsTable.findFirst({
    where: and(
      eq(followsTable.followerId, followerId),
      eq(followsTable.followingId, followingId)
    ),
  });

  // 2. Check if they sent a request to me
  const theirSentRequest = await db.query.followsTable.findFirst({
    where: and(
      eq(followsTable.followerId, followingId),
      eq(followsTable.followingId, followerId)
    ),
  });

  if (mySentRequest) {
    // If I already sent it (pending or accepted), toggle means REMOVE/CANCEL
    await db
      .delete(followsTable)
      .where(and(
        eq(followsTable.followerId, followerId),
        eq(followsTable.followingId, followingId)
      ));
    
    // Emit real-time update to the other user
    console.log(`[SOCKET] Emitting connection_removed to user ${followingId} from user ${followerId}`);
    sendRealTimeNotification(followingId, { 
      type: 'connection_removed', 
      senderId: followerId,
      timestamp: Date.now() 
    });

    return { status: 'none' };
  } 
  
  if (theirSentRequest) {
    if (theirSentRequest.status === 'pending') {
      // If they requested me and it's pending, toggle means ACCEPT
      await db.update(followsTable)
        .set({ status: 'accepted' })
        .where(and(
          eq(followsTable.followerId, followingId),
          eq(followsTable.followingId, followerId)
        ));
      
      // Notify original requester
      console.log(`[SOCKET] Emitting connection_accepted to user ${followingId} from user ${followerId}`);
      await createNotification(followingId, followerId, 'connection_accepted', 'accepted your connection request');
      
      return { status: 'accepted' };
    } else {
      // If already accepted, toggle means DISCONNECT
      await db
        .delete(followsTable)
        .where(and(
          eq(followsTable.followerId, followingId),
          eq(followsTable.followingId, followerId)
        ));
      
      // Emit real-time update to the other user
      console.log(`[SOCKET] Emitting connection_removed to user ${followingId} from user ${followerId}`);
      sendRealTimeNotification(followingId, { 
        type: 'connection_removed', 
        senderId: followerId,
        timestamp: Date.now() 
      });

      return { status: 'none' };
    }
  }

  // 3. No connection exists, create new pending request
  await db.insert(followsTable).values({
    followerId,
    followingId,
    status: 'pending'
  });

  // Notify receiver
  await createNotification(followingId, followerId, 'connection_request', 'sent you a connection request');

  return { status: 'pending' };
};

export const respondToRequest = async (userId: string, requesterId: string, action: 'accept' | 'reject') => {
    // userId is the one receiving the request (followingId)
    // requesterId is the one who sent it (followerId)

    if (action === 'accept') {
        await db.update(followsTable)
            .set({ status: 'accepted' })
            .where(and(
                eq(followsTable.followerId, requesterId),
                eq(followsTable.followingId, userId)
            ));
        
        // Notify requester
        await createNotification(requesterId, userId, 'connection_accepted', 'accepted your connection request');

        return { status: 'accepted' };
    } else {
        await db.delete(followsTable)
            .where(and(
                eq(followsTable.followerId, requesterId),
                eq(followsTable.followingId, userId)
            ));
        
        // Emit real-time update to the requester
        console.log(`[SOCKET] Emitting connection_removed to user ${requesterId} from user ${userId}`);
        sendRealTimeNotification(requesterId, { 
          type: 'connection_removed', 
          senderId: userId,
          timestamp: Date.now()
        });

        return { status: 'none' };
    }
}

export const getNetworkStats = async (userId: string) => {
  const [stats] = await db
    .select({
      colleagues: sql<number>`(SELECT COUNT(*) FROM ${followsTable} WHERE (follower_id = ${userId} OR following_id = ${userId}) AND status = 'accepted')`,
      pendingRequests: sql<number>`(SELECT COUNT(*) FROM ${followsTable} WHERE following_id = ${userId} AND status = 'pending')`,
    })
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);

  return {
    colleagues: Number(stats?.colleagues || 0),
    coAuthors: 0, // Simplified for now
    pendingRequests: Number(stats?.pendingRequests || 0),
  };
};

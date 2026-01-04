import { Server } from "socket.io";
import { jwtVerify } from "jose";
import { sendMessage, markMessagesAsRead, getOrCreateConversation } from "./messages.service.js";
import { setIO, sendRealTimeMessage, sendRealTimeNotification } from "../../utils/socket-emitter.js";

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is not defined in environment variables");
}

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET);

const socketAuth = async (socket: any, next: any) => {
  try {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error("Authentication error"));
    }

    const { payload } = await jwtVerify(token, JWT_SECRET);
    socket.user = payload as { id: string; [key: string]: any };
    next();
  } catch (err) {
    next(new Error("Authentication error"));
  }
};

const onlineUsers = new Set<string>();

export const initializeSocketIO = (io: Server) => {
  setIO(io);
  io.use(socketAuth);

  io.on("connection", (socket) => {
    const userId = (socket as any).user.id as string;
    console.log(`User ${userId} connected to messaging`);

    // Add to online users and broadcast
    onlineUsers.add(userId);
    io.emit("user_connected", { userId });

    // Join user to their personal room for private messages and notifications
    socket.join(`user_${userId}`);

    // Send current online users to the newly connected user
    socket.emit("online_users", Array.from(onlineUsers));

    // Handle sending a message
    socket.on("send_message", async (data: { receiverId: string; content: string }) => {
      try {
        // Get or create conversation
        const conversationId = await getOrCreateConversation(userId, data.receiverId);
        
        const message = await sendMessage(conversationId, userId, data.receiverId, data.content);

        if (message) {
          // Send message to receiver's room
          sendRealTimeMessage(data.receiverId, {
            id: message.id,
            conversationId,
            content: message.content,
            senderId: message.senderId,
            receiverId: message.receiverId,
            createdAt: message.createdAt,
          });
          
          // Send confirmation back to sender
          socket.emit("message_sent", {
            ...message,
            conversationId,
          });
        }
      } catch (error) {
        console.error("Error sending message via socket:", error);
        socket.emit("message_error", { error: "Failed to send message" });
      }
    });

    // Handle marking messages as read
    socket.on("mark_messages_read", async (data: { conversationId: string; senderId?: string }) => {
      try {
        await markMessagesAsRead(data.conversationId, userId);
        
        // Notify the user who marked them (for local UI update confirmation)
        socket.emit("messages_marked_read", { conversationId: data.conversationId });

        // If we have the senderId, notify them so they see the blue checkmarks
        if (data.senderId) {
          io.to(`user_${data.senderId}`).emit("messages_marked_read", { 
            conversationId: data.conversationId,
            readerId: userId
          });
        }
      } catch (error) {
        console.error("Error marking messages as read:", error);
      }
    });

    // Handle typing indicators
    socket.on("typing", (data: { receiverId: string; isTyping: boolean }) => {
      socket.to(`user_${data.receiverId}`).emit("user_typing", {
        userId,
        isTyping: data.isTyping,
      });
    });

    socket.on("disconnect", () => {
      console.log(`User ${userId} disconnected from messaging`);
      onlineUsers.delete(userId);
      io.emit("user_disconnected", { userId });
    });
  });
};
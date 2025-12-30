import { Server } from "socket.io";
import { jwtVerify } from "jose";
import { sendMessage, markMessagesAsRead, getOrCreateConversation } from "./messages.service.js";
import { setIO, sendRealTimeMessage, sendRealTimeNotification } from "../../utils/socket-emitter.js";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "your-secret-key"
);

const socketAuth = async (socket: any, next: any) => {
  try {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error("Authentication error"));
    }

    const { payload } = await jwtVerify(token, JWT_SECRET);
    socket.user = payload;
    next();
  } catch (err) {
    next(new Error("Authentication error"));
  }
};

export const initializeSocketIO = (io: Server) => {
  setIO(io);
  io.use(socketAuth);

  io.on("connection", (socket) => {
    const userId = (socket as any).user.id;
    console.log(`User ${userId} connected to messaging`);

    // Join user to their personal room for private messages
    socket.join(`user_${userId}`);

    // Handle sending a message
    socket.on("send_message", async (data: { receiverId: number; content: string }) => {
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
          
          // Send notification event as well (Socket only, or DB backed if service called)
          // Since we might call createNotification in service, we might duplicate if we do it here too.
          // Let's rely on the service to handle notifications if we decide to persist them.
          // For now, removing the direct notification emission here and relying on what we decide for persistence.
          // The user requested "notifications page", so persistence is preferred.
          // I will add createNotification call in messages.service.ts instead.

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
    socket.on("mark_messages_read", async (data: { conversationId: number }) => {
      try {
        await markMessagesAsRead(data.conversationId, userId);
        
        socket.emit("messages_marked_read", { conversationId: data.conversationId });
      } catch (error) {
        console.error("Error marking messages as read:", error);
      }
    });

    // Handle typing indicators
    socket.on("typing", (data: { receiverId: number; isTyping: boolean }) => {
      socket.to(`user_${data.receiverId}`).emit("user_typing", {
        userId,
        isTyping: data.isTyping,
      });
    });

    socket.on("disconnect", () => {
      console.log(`User ${userId} disconnected from messaging`);
    });
  });
};
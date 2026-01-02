import { Server } from "socket.io";

let ioInstance: Server | null = null;

export const setIO = (io: Server) => {
  ioInstance = io;
};

export const getIO = () => ioInstance;

export const sendRealTimeNotification = (userId: string, notification: any) => {
  if (ioInstance) {
    ioInstance.to(`user_${userId}`).emit("new_notification", notification);
  }
};

export const sendRealTimeMessage = (userId: string, message: any) => {
  if (ioInstance) {
    ioInstance.to(`user_${userId}`).emit("new_message", message);
  }
};

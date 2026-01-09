import { useUser } from "@/hooks/use-user";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { io, Socket } from "socket.io-client";

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  onlineUsers: string[];
  isUserOnline: (userId: string) => boolean;
}

const SocketContext = createContext<SocketContextType>({
  socket: null,
  isConnected: false,
  onlineUsers: [],
  isUserOnline: () => false,
});

export const SocketProvider = ({ children }: { children: ReactNode }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const { data: user } = useUser();

  const isUserOnline = useCallback(
    (userId: string) => onlineUsers.includes(userId),
    [onlineUsers]
  );

  useEffect(() => {
    if (!user) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
        setIsConnected(false);
        setOnlineUsers([]);
      }
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) return;

    const newSocket = io("https://backend-536945476468.us-central1.run.app/", {
      auth: {
        token,
      },
      transports: ["websocket"],
    });

    newSocket.on("connect", () => {
      setIsConnected(true);
    });

    newSocket.on("disconnect", () => {
      setIsConnected(false);
      setOnlineUsers([]);
    });

    const handleOnlineUsers = (users: string[]) => setOnlineUsers(users);
    const handleUserConnected = ({ userId }: { userId: string }) =>
      setOnlineUsers((prev) => [...new Set([...prev, userId])]);
    const handleUserDisconnected = ({ userId }: { userId: string }) =>
      setOnlineUsers((prev) => prev.filter((id) => id !== userId));

    newSocket.on("online_users", handleOnlineUsers);
    newSocket.on("user_connected", handleUserConnected);
    newSocket.on("user_disconnected", handleUserDisconnected);

    setSocket(newSocket);

    return () => {
      newSocket.off("online_users", handleOnlineUsers);
      newSocket.off("user_connected", handleUserConnected);
      newSocket.off("user_disconnected", handleUserDisconnected);
      newSocket.close();
    };
  }, [user?.id]); // Only recreate if user ID changes

  return (
    <SocketContext.Provider
      value={{ socket, isConnected, onlineUsers, isUserOnline }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  return useContext(SocketContext);
};

interface Message {
  id: string;
  conversationId: string;
  content: string;
  senderId: string;
  receiverId: string;
  createdAt: string;
}

export const useMessaging = () => {
  const { socket } = useSocket();
  const [incomingMessage, setIncomingMessage] = useState<Message | null>(null);
  const [messageSent, setMessageSent] = useState<Message | null>(null);
  const [typingUser, setTypingUser] = useState<{
    userId: string;
    isTyping: boolean;
  } | null>(null);
  const [lastReadConversation, setLastReadConversation] = useState<{
    conversationId: string;
    readerId?: string;
  } | null>(null);

  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (message: Message) => setIncomingMessage(message);
    const handleUserTyping = (data: { userId: string; isTyping: boolean }) =>
      setTypingUser(data);
    const handleMessageSent = (message: Message) => setMessageSent(message);
    const handleMessagesRead = (data: {
      conversationId: string;
      readerId?: string;
    }) => setLastReadConversation(data);

    socket.on("new_message", handleNewMessage);
    socket.on("user_typing", handleUserTyping);
    socket.on("message_sent", handleMessageSent);
    socket.on("messages_marked_read", handleMessagesRead);

    return () => {
      socket.off("new_message", handleNewMessage);
      socket.off("user_typing", handleUserTyping);
      socket.off("message_sent", handleMessageSent);
      socket.off("messages_marked_read", handleMessagesRead);
    };
  }, [socket]);

  const sendMessage = useCallback(
    (receiverId: string, content: string) => {
      if (!socket) return false;
      socket.emit("send_message", { receiverId, content });
      return true;
    },
    [socket]
  );

  const markMessagesAsRead = useCallback(
    (conversationId: string, senderId?: string) => {
      if (!socket) return false;
      socket.emit("mark_messages_read", { conversationId, senderId });
      return true;
    },
    [socket]
  );

  const emitTyping = useCallback(
    (receiverId: string, isTyping: boolean) => {
      if (!socket) return false;
      socket.emit("typing", { receiverId, isTyping });
      return true;
    },
    [socket]
  );

  return {
    sendMessage,
    markMessagesAsRead,
    emitTyping,
    incomingMessage,
    messageSent,
    typingUser,
    lastReadConversation,
  };
};

export const useOnlineStatus = () => {
  const { onlineUsers, isUserOnline } = useSocket();
  return { onlineUsers, isUserOnline };
};

export const useNotifications = () => {
  const { socket } = useSocket();
  const [latestNotification, setLatestNotification] = useState<Record<
    string,
    unknown
  > | null>(null);

  useEffect(() => {
    if (!socket) return;

    const handleNewNotification = (notification: Record<string, unknown>) =>
      setLatestNotification(notification);
    socket.on("new_notification", handleNewNotification);

    return () => {
      socket.off("new_notification", handleNewNotification);
    };
  }, [socket]);

  return { latestNotification };
};

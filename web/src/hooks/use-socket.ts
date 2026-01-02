import { useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import { useUser } from "@/hooks/use-user";

interface Message {
  id: string;
  conversationId: string;
  content: string;
  senderId: string;
  receiverId: string;
  createdAt: string;
}

export const useSocket = () => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const { data: user } = useUser();

  useEffect(() => {
    if (!user) return;

    const token = localStorage.getItem('token');
    if (!token) return;

    const newSocket = io('http://localhost:5000', {
      auth: {
        token,
      },
      transports: ['websocket'],
    });

    newSocket.on('connect', () => {
      setIsConnected(true);
    });

    newSocket.on('disconnect', () => {
      setIsConnected(false);
    });

    newSocket.on('connect_error', () => {
      setIsConnected(false);
    });

    const setupSocket = () => {
      setSocket(newSocket);
    };

    setupSocket();

    return () => {
      newSocket.close();
    };
  }, [user]);

  return { socket, isConnected };
};

export const useMessaging = () => {
  const { socket } = useSocket();
  const [incomingMessage, setIncomingMessage] = useState<Message | null>(null);
  const [messageSent, setMessageSent] = useState<Message | null>(null);
  const [typingUser, setTypingUser] = useState<{ userId: string; isTyping: boolean } | null>(null);
  const [lastReadConversation, setLastReadConversation] = useState<{ conversationId: string; readerId?: string } | null>(null);

  useEffect(() => {
    if (!socket) return;

    socket.on('new_message', (message: Message) => {
      setIncomingMessage(message);
    });

    socket.on('user_typing', (data: { userId: string; isTyping: boolean }) => {
      setTypingUser(data);
    });

    socket.on('message_sent', (message: Message) => {
      setMessageSent(message);
    });

    socket.on('messages_marked_read', (data: { conversationId: string; readerId?: string }) => {
      setLastReadConversation(data);
    });

    socket.on('message_error', () => {
    });

    return () => {
      socket.off('new_message');
      socket.off('user_typing');
      socket.off('message_sent');
      socket.off('messages_marked_read');
      socket.off('message_error');
    };
  }, [socket]);

  const sendMessage = (receiverId: string, content: string) => {
    if (!socket) return false;
    
    socket.emit('send_message', { receiverId, content });
    return true;
  };

  const markMessagesAsRead = (conversationId: string, senderId?: string) => {
    if (!socket) return false;
    
    socket.emit('mark_messages_read', { conversationId, senderId });
    return true;
  };

  const emitTyping = (receiverId: string, isTyping: boolean) => {
    if (!socket) return false;
    
    socket.emit('typing', { receiverId, isTyping });
    return true;
  };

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
  const { socket } = useSocket();
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);

  useEffect(() => {
    if (!socket) return;

    socket.on('online_users', (users: string[]) => {
      setOnlineUsers(users);
    });

    socket.on('user_connected', ({ userId }: { userId: string }) => {
      setOnlineUsers((prev) => [...new Set([...prev, userId])]);
    });

    socket.on('user_disconnected', ({ userId }: { userId: string }) => {
      setOnlineUsers((prev) => prev.filter((id) => id !== userId));
    });

    return () => {
      socket.off('online_users');
      socket.off('user_connected');
      socket.off('user_disconnected');
    };
  }, [socket]);

  const isUserOnline = (userId: string) => onlineUsers.includes(userId);

  return { onlineUsers, isUserOnline };
};

export const useNotifications = () => {
  const { socket } = useSocket();
  const [latestNotification, setLatestNotification] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    if (!socket) return;

    socket.on('new_notification', (notification: Record<string, unknown>) => {
        setLatestNotification(notification);
    });

    return () => {
      socket.off('new_notification');
    };
  }, [socket]);

  return { latestNotification };
};
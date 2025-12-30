import { useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import { useUser } from "@/hooks/use-user";

interface Message {
  id: number;
  conversationId: number;
  content: string;
  senderId: number;
  receiverId: number;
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
      console.log('[SOCKET] Connected to server');
      setIsConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('[SOCKET] Disconnected from server');
      setIsConnected(false);
    });

    newSocket.on('connect_error', (error) => {
      console.error('[SOCKET] Connection error:', error);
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
  const [typingUser, setTypingUser] = useState<{ userId: number; isTyping: boolean } | null>(null);

  useEffect(() => {
    if (!socket) return;

    socket.on('new_message', (message: Message) => {
      setIncomingMessage(message);
    });

    socket.on('user_typing', (data: { userId: number; isTyping: boolean }) => {
      setTypingUser(data);
    });

    socket.on('message_sent', (message: Message) => {
      console.log('Message sent successfully:', message);
      setMessageSent(message);
    });

    socket.on('message_error', (error: { error: string }) => {
      console.error('Message error:', error);
    });

    return () => {
      socket.off('new_message');
      socket.off('user_typing');
      socket.off('message_sent');
      socket.off('message_error');
    };
  }, [socket]);

  const sendMessage = (receiverId: number, content: string) => {
    if (!socket) return false;
    
    socket.emit('send_message', { receiverId, content });
    return true;
  };

  const markMessagesAsRead = (conversationId: number) => {
    if (!socket) return false;
    
    socket.emit('mark_messages_read', { conversationId });
    return true;
  };

  const emitTyping = (receiverId: number, isTyping: boolean) => {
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
  };
};

export const useNotifications = () => {
  const { socket } = useSocket();
  const [latestNotification, setLatestNotification] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    if (!socket) return;

    socket.on('new_notification', (notification: Record<string, unknown>) => {
        console.log('[SOCKET] Hook received new_notification:', notification);
        setLatestNotification(notification);
    });

    return () => {
      socket.off('new_notification');
    };
  }, [socket]);

  return { latestNotification };
};
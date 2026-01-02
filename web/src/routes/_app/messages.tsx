import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UserAvatar } from "@/components/user-avatar";
import { api } from "@/lib/api";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useMessaging, useOnlineStatus } from "@/hooks/use-socket";
import { useUser } from "@/hooks/use-user";
import {
  MoreVertical,
  Paperclip,
  Plus,
  Search,
  Send,
  ShieldCheck,
  CheckCheck,
} from "lucide-react";
import { InlineLoader, Loader } from "@/components/loader";
import { motion } from "motion/react";
import { useEffect, useState, useRef } from "react";
import type { User } from "@/hooks/use-user";

interface Conversation {
  id: number;
  user: User;
  lastMessage?: {
    id: number;
    content: string;
    createdAt: string;
    senderId: number;
    isRead: boolean;
  };
}

interface Message {
  id: number;
  content: string;
  senderId: number;
  receiverId: number;
  isRead: boolean;
  createdAt: string;
}

export const Route = createFileRoute("/_app/messages")({
  component: MessagesPage,
});

export default function MessagesPage() {
  const { data: currentUser } = useUser();
  const [selectedConversationId, setSelectedConversationId] = useState<number | null>(null);

  useEffect(() => {
    document.title = "Messages | Trackademic";
  }, []);

  const [messageInput, setMessageInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const queryClient = useQueryClient();
  const { 
    sendMessage: sendSocketMessage, 
    incomingMessage, 
    messageSent, 
    emitTyping, 
    typingUser, 
    markMessagesAsRead,
    lastReadConversation
  } = useMessaging();
  const { isUserOnline } = useOnlineStatus();

  const { data: conversations, isLoading: conversationsLoading } = useQuery<Conversation[]>({
    queryKey: ["conversations"],
    queryFn: async () => {
      const res = await api.get("/messages");
      return res.data;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchOnWindowFocus: false,
  });

  const { data: messages, isLoading: messagesLoading } = useQuery<Message[]>({
    queryKey: ["messages", selectedConversationId],
    queryFn: async () => {
      if (!selectedConversationId) return [];
      const res = await api.get(`/messages/${selectedConversationId}`);
      return res.data;
    },
    enabled: !!selectedConversationId,
  });

  const selectedConversation = conversations?.find((c) => c.id === selectedConversationId) || conversations?.[0];

  useEffect(() => {
    if (conversations && conversations.length > 0 && !selectedConversationId) {
      const selectFirstConversation = () => {
        setSelectedConversationId(conversations[0].id);
      };
      selectFirstConversation();
    }
  }, [conversations, selectedConversationId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingUser, selectedConversationId]);

  // Handle incoming messages
  useEffect(() => {
    if (incomingMessage) {
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
      if (selectedConversationId && (incomingMessage.conversationId === selectedConversationId)) {
        queryClient.invalidateQueries({ queryKey: ["messages", selectedConversationId] });
      }
    }
  }, [incomingMessage, selectedConversationId, queryClient]);

  // Handle sent messages confirmation
  useEffect(() => {
    if (messageSent) {
       queryClient.invalidateQueries({ queryKey: ["conversations"] });
       if (selectedConversationId && (messageSent.conversationId === selectedConversationId)) {
         queryClient.invalidateQueries({ queryKey: ["messages", selectedConversationId] });
       }
    }
  }, [messageSent, selectedConversationId, queryClient]);

  // Handle read receipts
  useEffect(() => {
    if (lastReadConversation) {
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
      queryClient.invalidateQueries({ queryKey: ["messages", "unread", "count"] });
      if (selectedConversationId && (lastReadConversation.conversationId === selectedConversationId)) {
        queryClient.invalidateQueries({ queryKey: ["messages", selectedConversationId] });
      }
    }
  }, [lastReadConversation, selectedConversationId, queryClient]);

  // Mark messages as read
  useEffect(() => {
    if (selectedConversationId && messages && messages.length > 0 && selectedConversation) {
        const hasUnread = messages.some(m => !m.isRead && m.receiverId === currentUser?.id);
        if (hasUnread) {
            markMessagesAsRead(selectedConversationId, selectedConversation.user.id);
        }
    }
  }, [selectedConversationId, messages, markMessagesAsRead, currentUser, selectedConversation]);

  const handleSendMessage = () => {
    if (messageInput.trim() && selectedConversation) {
      // Send via Socket.IO ONLY
      const sent = sendSocketMessage(selectedConversation.user.id, messageInput.trim());
      if (sent) {
        setMessageInput("");
        setIsTyping(false);
        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
            emitTyping(selectedConversation.user.id, false);
        }
      }
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setMessageInput(value);
    
    if (selectedConversation) {
        // Start typing status if not already
        if (!isTyping && value.trim()) {
          setIsTyping(true);
          emitTyping(selectedConversation.user.id, true);
        }

        // Clear existing timeout
        if (typingTimeoutRef.current) {
          clearTimeout(typingTimeoutRef.current);
        }

        // Set new timeout to stop typing after 2 seconds of inactivity
        if (value.trim()) {
          typingTimeoutRef.current = setTimeout(() => {
            setIsTyping(false);
            emitTyping(selectedConversation.user.id, false);
          }, 2000);
        } else {
            // If empty, stop immediately
            setIsTyping(false);
            emitTyping(selectedConversation.user.id, false);
        }
    }
  };

  if (conversationsLoading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-[#F9F9F8]">
        <Loader />
      </div>
    );
  }

  return (
    <main className="h-[calc(100vh-3.6rem)] bg-background overflow-hidden flex flex-col font-sans">
      <div className="max-w-7xl mx-auto w-full flex-1 flex overflow-hidden border-x border-border">
        {/* LEFT: CONVERSATIONS LIST */}
        <aside className="w-80 md:w-96 border-r border-border flex flex-col bg-white">
          <div className="p-5 border-b border-border space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold tracking-tight text-foreground">
                Messages
              </h2>
              <Button size="icon" variant="ghost" className="size-8 rounded-full">
                <Plus size={18} />
              </Button>
            </div>
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
              <Input
                placeholder="Search conversations..."
                className="w-full bg-secondary/50 border-none rounded-full py-2 pl-10 pr-4 text-sm focus:ring-1 focus:ring-primary/20 outline-none transition-all placeholder:text-muted-foreground/60"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {conversations && conversations.length > 0 ? (
              conversations.map((conversation) => (
                <ConversationThread
                  key={conversation.id}
                  conversation={conversation}
                  isActive={selectedConversation?.id === conversation.id}
                  onClick={() => setSelectedConversationId(conversation.id)}
                  currentUserId={currentUser?.id}
                  isOnline={isUserOnline(conversation.user.id)}
                />
              ))
            ) : (
              <div className="p-8 text-center text-zinc-400 italic text-sm">
                No conversations yet. Connect with investigators to start messaging.
              </div>
            )}
          </div>
        </aside>

        {/* RIGHT: CONVERSATION VIEW */}
        <section className="flex-1 flex flex-col bg-secondary/10">
          {selectedConversation ? (
            <>
              {/* Active Conversation Header */}
              <header className="h-16 border-b border-border px-6 flex items-center justify-between bg-white/80 backdrop-blur-md sticky top-0 z-10">
                <div className="flex items-center gap-3">
                  <UserAvatar
                    name={selectedConversation.user.name}
                    image={selectedConversation.user.image}
                    className="size-9 border border-border"
                    fallbackClassName="bg-primary/5 text-primary text-xs font-bold uppercase"
                  />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-sm font-bold text-foreground leading-none">
                        {selectedConversation.user.name}
                      </h3>
                      <ShieldCheck size={14} className="text-primary" />
                    </div>
                    <div className="flex items-center gap-1.5 mt-1">
                      {typingUser?.userId === selectedConversation.user.id && typingUser.isTyping ? (
                          <span className="text-[10px] font-medium text-green-600 animate-pulse">
                              Typing...
                          </span>
                      ) : (
                          <>
                             <div className={`size-1.5 rounded-full ${isUserOnline(selectedConversation.user.id) ? 'bg-emerald-500' : 'bg-zinc-300'}`} />
                             <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                               {isUserOnline(selectedConversation.user.id) ? 'Online' : 'Offline'}
                             </span>
                          </>
                      )}
                    </div>
                  </div>
                </div>
                <Button variant="ghost" size="icon" className="rounded-full">
                  <MoreVertical size={18} className="text-muted-foreground" />
                </Button>
              </header>

              {/* Message List */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6 flex flex-col">
                <div className="flex justify-center mb-4">
                  <span className="text-[10px] font-bold text-muted-foreground/50 uppercase bg-secondary/50 px-3 py-1 rounded-full">
                    Academic Session: {new Date().toLocaleDateString()}
                  </span>
                </div>

                {messagesLoading ? (
                  <div className="flex items-center justify-center">
                    <InlineLoader />
                  </div>
                ) : messages && messages.length > 0 ? (
                  messages.map((message) => (
                    <MessageBubble
                      key={message.id}
                      content={message.content}
                      time={new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      isOwn={message.senderId === currentUser?.id}
                      isRead={message.isRead}
                    />
                  ))
                ) : (
                  <div className="text-center text-muted-foreground italic">
                    No messages yet. Start the conversation!
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <div className="p-4 bg-white border-t border-border">
                <div className="max-w-3xl mx-auto flex items-end gap-2 bg-secondary/40 rounded-2xl p-2 pr-3">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-full text-muted-foreground shrink-0"
                  >
                    <Paperclip size={20} />
                  </Button>
                  <Input
                    value={messageInput}
                    onChange={handleInputChange}
                    onKeyPress={handleKeyPress}
                    placeholder={typingUser?.isTyping ? "User is typing..." : "Type a message..."}
                    className="flex-1 bg-transparent focus-visible:border-none focus-visible:ring-0 outline-none shadow-none border-none focus:ring-0 resize-none text-sm py-2 px-2 min-h-[40px] max-h-[150px] placeholder:text-muted-foreground/60"
                  />
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={handleSendMessage}
                    disabled={!messageInput.trim()}
                    className="size-9 bg-primary text-white rounded-full flex items-center justify-center shrink-0 shadow-lg shadow-primary/20 hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Send size={18} />
                  </motion.button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-zinc-400 italic">
              Select a conversation to start messaging.
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

// COMPONENTS

interface ConversationThreadProps {
  conversation: Conversation;
  isActive: boolean;
  onClick: () => void;
  currentUserId?: number;
  isOnline?: boolean;
}

function ConversationThread({ conversation, isActive, onClick, currentUserId, isOnline }: ConversationThreadProps) {
  return (
    <button
      onClick={onClick}
      className={`w-full p-4 flex gap-3 text-left transition-all border-b border-border/40 ${
        isActive ? "bg-primary/5" : "bg-transparent hover:bg-secondary/30"
      }`}
    >
      <div className="relative shrink-0">
        <UserAvatar
          name={conversation.user.name}
          image={conversation.user.image}
          className="size-12 border border-border/50 shadow-sm"
          fallbackClassName="bg-white font-serif italic text-sm"
        />
        {isOnline && (
          <span className="absolute bottom-0 right-0 size-3 bg-emerald-500 border-2 border-white rounded-full" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-baseline mb-1">
          <div className="flex items-center gap-1">
            <span
              className={`text-sm tracking-tight truncate ${
                isActive
                  ? "font-bold text-foreground"
                  : "font-semibold text-muted-foreground group-hover:text-foreground"
              }`}
            >
              {conversation.user.name}
            </span>
            <ShieldCheck size={12} className="text-primary" />
          </div>
          <span className="text-[10px] font-medium text-muted-foreground/60">
            {conversation.lastMessage
              ? new Date(conversation.lastMessage.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : ""}
          </span>
        </div>
        <p
          className={`text-xs truncate leading-snug ${
            isActive ? "text-foreground font-medium" : "text-muted-foreground"
          }`}
        >
          {conversation.lastMessage
            ? conversation.lastMessage.senderId === currentUserId
              ? `You: ${conversation.lastMessage.content}`
              : conversation.lastMessage.content
            : "No messages yet"}
        </p>
      </div>
    </button>
  );
}

interface MessageBubbleProps {
  content: string;
  time: string;
  isOwn: boolean;
  isRead: boolean;
}

function MessageBubble({ content, time, isOwn, isRead }: MessageBubbleProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex ${isOwn ? "justify-end" : "justify-start"}`}
    >
      <div
        className={`max-w-[80%] md:max-w-[60%] flex flex-col ${
          isOwn ? "items-end" : "items-start"
        }`}
      >
        <div
          className={`
          px-4 py-2.5 text-sm leading-relaxed
          ${
            isOwn
              ? "bg-primary text-white rounded-2xl rounded-tr-none shadow-sm shadow-primary/10"
              : "bg-white text-foreground border border-border rounded-2xl rounded-tl-none shadow-sm"
          }
        `}
        >
          {content}
        </div>
        <div className="flex items-center gap-1 mt-1.5 select-none">
            <span className="text-[10px] font-bold text-muted-foreground/40 uppercase tracking-tighter">
                {time}
            </span>
            {isOwn && (
                <CheckCheck size={14} className={isRead ? "text-blue-500" : "text-muted-foreground/30"} />
            )}
        </div>
      </div>
    </motion.div>
  );
}

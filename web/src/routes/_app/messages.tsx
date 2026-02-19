import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UserAvatar } from "@/components/user-avatar";
import { api } from "@/lib/api";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMessaging, useOnlineStatus } from "@/hooks/use-socket";
import { useUser } from "@/hooks/use-user";
import {
  MoreVertical,
  Search,
  Send,
  ShieldCheck,
  CheckCheck,
  ChevronLeft,
  MessageSquare,
  UserIcon,
  Trash2,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { InlineLoader, Loader } from "@/components/loader";
import { motion } from "motion/react";
import { useEffect, useState, useRef } from "react";
import type { User } from "@/hooks/use-user";
import { cn } from "@/lib/utils";

interface Conversation {
  id: string;
  user: User;
  lastMessage?: {
    id: string;
    content: string;
    createdAt: string;
    senderId: string;
    isRead: boolean;
  };
}

interface Message {
  id: string;
  content: string;
  senderId: string;
  receiverId: string;
  isRead: boolean;
  createdAt: string;
}

export const Route = createFileRoute("/_app/messages")({
  validateSearch: (search: Record<string, unknown>): { userId?: string } => {
    return {
      userId: search.userId as string | undefined,
    };
  },
  component: MessagesPage,
});

export default function MessagesPage() {
  const { data: currentUser } = useUser();
  const { userId: targetUserId } = Route.useSearch();
  const navigate = useNavigate();
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [showMobileChat, setShowMobileChat] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Track if we've already processed the targetUserId to avoid loops
  const [processedTargetUserId, setProcessedTargetUserId] = useState<string | null>(null);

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

  const filteredConversations = conversations?.filter((c) => 
    c.user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.user.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const [placeholderConversation, setPlaceholderConversation] = useState<Conversation | null>(null);

  const { data: targetUser } = useQuery<User>({
    queryKey: ["profile", targetUserId],
    queryFn: async () => {
      const res = await api.get(`/profile/${targetUserId}`); // Assuming we can fetch by ID or username
      return res.data;
    },
    enabled: !!targetUserId && (!conversations || !conversations.find(c => c.user.id === targetUserId)),
  });

  const { data: messages, isLoading: messagesLoading } = useQuery<Message[]>({
    queryKey: ["messages", selectedConversationId],
    queryFn: async () => {
      if (!selectedConversationId || selectedConversationId === "new") return [];
      const res = await api.get(`/messages/${selectedConversationId}`);
      return res.data;
    },
    enabled: !!selectedConversationId && selectedConversationId !== "new",
  });

  const selectedConversation = selectedConversationId === "new" 
    ? placeholderConversation 
    : conversations?.find((c) => c.id === selectedConversationId);

  useEffect(() => {
    if (conversations) {
      if (targetUserId && targetUserId !== processedTargetUserId) {
        const targetConv = conversations.find(c => c.user.id === targetUserId);
        if (targetConv) {
          setSelectedConversationId(targetConv.id);
          setPlaceholderConversation(null);
          setShowMobileChat(true);
          setProcessedTargetUserId(targetUserId);
          // Clear search parameter to allow switching conversations
          navigate({ to: "/messages", replace: true, search: {} });
        } else if (targetUser) {
            // Create a temporary conversation object
            setPlaceholderConversation({
                id: "new",
                user: targetUser,
            });
            setSelectedConversationId("new");
            setShowMobileChat(true);
            setProcessedTargetUserId(targetUserId);
            // Clear search parameter to allow switching conversations
            navigate({ to: "/messages", replace: true, search: {} });
        }
      } else if (!selectedConversationId && !targetUserId) {
        // Only auto-select on desktop
        if (window.innerWidth >= 768 && conversations.length > 0) {
          setSelectedConversationId(conversations[0].id);
        }
      }
    }
  }, [conversations, targetUserId, selectedConversationId, targetUser, processedTargetUserId, navigate]);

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
    if (selectedConversationId && messages && messages.length > 0 && selectedConversation && selectedConversationId !== "new") {
        const hasUnread = messages.some(m => !m.isRead && m.receiverId === currentUser?.id);
        if (hasUnread) {
            markMessagesAsRead(selectedConversationId, selectedConversation.user.id);
            // Immediately refetch unread count for UI responsiveness
            queryClient.refetchQueries({ queryKey: ["messages", "unread", "count"] });
        }
    }
  }, [selectedConversationId, messages, markMessagesAsRead, currentUser, selectedConversation, queryClient]);

  const handleSendMessage = () => {
    if (messageInput.trim() && selectedConversation) {
      const sent = sendSocketMessage(selectedConversation.user.id, messageInput.trim());
      if (sent) {
        setMessageInput("");
        setIsTyping(false);
        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
            emitTyping(selectedConversation.user.id, false);
        }
        
        // If it was a new conversation, we need to refresh to get the real ID
        if (selectedConversationId === "new") {
            setTimeout(() => {
                queryClient.invalidateQueries({ queryKey: ["conversations"] });
            }, 500);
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
        if (!isTyping && value.trim()) {
          setIsTyping(true);
          emitTyping(selectedConversation.user.id, true);
        }

        if (typingTimeoutRef.current) {
          clearTimeout(typingTimeoutRef.current);
        }

        if (value.trim()) {
          typingTimeoutRef.current = setTimeout(() => {
            setIsTyping(false);
            emitTyping(selectedConversation.user.id, false);
          }, 2000);
        } else {
            setIsTyping(false);
            emitTyping(selectedConversation.user.id, false);
        }
    }
  };

  const handleSelectConversation = (id: string) => {
    setSelectedConversationId(id);
    setShowMobileChat(true);
    // Ensure search parameter is clear when switching manually
    navigate({ to: "/messages", search: {} });
  };

  const handleBackToList = () => {
    setShowMobileChat(false);
  };

  if (conversationsLoading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-[#F9F9F8]">
        <Loader />
      </div>
    );
  }

  return (
    <main className="h-[calc(100vh-3.5rem)] bg-background overflow-hidden flex flex-col font-sans">
      <div className="max-w-7xl mx-auto w-full flex-1 flex overflow-hidden border-x border-border relative">
        {/* LEFT: CONVERSATIONS LIST */}
        <aside className={cn(
          "w-full md:w-80 lg:w-96 border-r border-border flex flex-col bg-white transition-all duration-300",
          showMobileChat ? "hidden md:flex" : "flex"
        )}>
          <div className="p-4 md:p-5 border-b border-border space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold tracking-tight text-foreground uppercase">
                Academic Discussions
              </h2>
            </div>
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
              <Input
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-secondary/50 border-none rounded-full py-2 pl-10 pr-4 text-xs focus:ring-1 focus:ring-primary/20 outline-none transition-all placeholder:text-muted-foreground/60 h-9"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {filteredConversations && filteredConversations.length > 0 ? (
              filteredConversations.map((conversation) => (
                <ConversationThread
                  key={conversation.id}
                  conversation={conversation}
                  isActive={selectedConversationId === conversation.id}
                  onClick={() => handleSelectConversation(conversation.id)}
                  currentUserId={currentUser?.id}
                  isOnline={isUserOnline(conversation.user.id)}
                />
              ))
            ) : (
              <div className="p-8 text-center text-zinc-400 italic text-sm font-serif">
                No active archives found.
              </div>
            )}
          </div>
        </aside>

        {/* RIGHT: CONVERSATION VIEW */}
        <section className={cn(
          "flex-1 flex flex-col bg-secondary/5 transition-all duration-300",
          !showMobileChat ? "hidden md:flex" : "flex"
        )}>
          {selectedConversation ? (
            <>
              {/* Active Conversation Header */}
              <header className="h-14 border-b border-border px-4 md:px-6 flex items-center justify-between bg-white/80 backdrop-blur-md sticky top-0 z-10">
                <div className="flex items-center gap-3">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="md:hidden -ml-2 text-muted-foreground"
                    onClick={handleBackToList}
                  >
                    <ChevronLeft size={24} />
                  </Button>
                  <UserAvatar
                    name={selectedConversation.user.name}
                    image={selectedConversation.user.image}
                    className="size-8 md:size-9 border border-border"
                    fallbackClassName="bg-primary/5 text-primary text-[10px] md:text-xs font-bold uppercase"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-sm font-bold text-foreground leading-none truncate">
                        {selectedConversation.user.name}
                      </h3>
                      <ShieldCheck size={14} className="text-primary shrink-0" />
                    </div>
                    <div className="flex items-center gap-1.5 mt-1">
                      {typingUser?.userId === selectedConversation.user.id && typingUser.isTyping ? (
                          <span className="text-[10px] font-medium text-green-600 animate-pulse uppercase tracking-tighter">
                              Transmitting...
                          </span>
                      ) : (
                          <>
                             <div className={`size-1.5 rounded-full ${isUserOnline(selectedConversation.user.id) ? 'bg-emerald-500' : 'bg-zinc-300'}`} />
                             <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                               {isUserOnline(selectedConversation.user.id) ? 'Active' : 'Offline'}
                             </span>
                          </>
                      )}
                    </div>
                  </div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="rounded-full shrink-0">
                      <MoreVertical size={18} className="text-muted-foreground" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem asChild>
                      <Link 
                        to="/profile/$username" 
                        params={{ username: selectedConversation.user.username }}
                        className="flex items-center cursor-pointer"
                      >
                        <UserIcon className="mr-2 size-4" />
                        <span>View Profile</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem 
                      className="text-red-600 focus:text-red-600 cursor-pointer"
                      onClick={() => {
                        // Placeholder for delete functionality
                        console.log("Delete archive for:", selectedConversation.id);
                      }}
                    >
                      <Trash2 className="mr-2 size-4" />
                      <span>Delete Archive</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </header>

              {/* Message List */}
              <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 flex flex-col">
                <div className="flex justify-center mb-4">
                  <span className="text-[9px] font-bold text-muted-foreground/40 uppercase bg-secondary/40 px-3 py-1 rounded-full tracking-widest">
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
                  <div className="text-center text-muted-foreground italic text-xs font-serif">
                    The discussion is currently empty.
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <div className="p-3 md:p-4 bg-white border-t border-border">
                <div className="max-w-3xl mx-auto flex items-end gap-2 bg-secondary/40 rounded-2xl p-1.5 md:p-2 pr-2 md:pr-3">
                  <Input
                    value={messageInput}
                    onChange={handleInputChange}
                    onKeyPress={handleKeyPress}
                    placeholder={typingUser?.isTyping ? "Transmitting..." : "Compose record..."}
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
            <div className="flex-1 flex flex-col items-center justify-center text-zinc-400 p-8 text-center">
              <div className="size-16 rounded-full bg-secondary/30 flex items-center justify-center mb-4">
                <MessageSquare size={32} className="text-zinc-300" />
              </div>
              <p className="text-sm font-serif italic">Select a peer to begin correspondence.</p>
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
  currentUserId?: string;
  isOnline?: boolean;
}

function ConversationThread({ conversation, isActive, onClick, currentUserId, isOnline }: ConversationThreadProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full p-4 flex gap-3 text-left transition-all border-b border-border/40",
        isActive ? "bg-primary/5" : "bg-transparent hover:bg-secondary/30"
      )}
    >
      <div className="relative shrink-0">
        <UserAvatar
          name={conversation.user.name}
          image={conversation.user.image}
          className="size-11 md:size-12 border border-border/50 shadow-sm"
          fallbackClassName="bg-white font-serif italic text-sm"
        />
        {isOnline && (
          <span className="absolute bottom-0 right-0 size-3 bg-emerald-500 border-2 border-white rounded-full" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-baseline mb-1">
          <div className="flex items-center gap-1 min-w-0">
            <span
              className={cn(
                "text-sm tracking-tight truncate",
                isActive ? "font-bold text-foreground" : "font-semibold text-muted-foreground"
              )}
            >
              {conversation.user.name}
            </span>
            <ShieldCheck size={12} className="text-primary shrink-0" />
          </div>
          <span className="text-[10px] font-medium text-muted-foreground/60 whitespace-nowrap ml-2">
            {conversation.lastMessage
              ? new Date(conversation.lastMessage.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : ""}
          </span>
        </div>
        <p
          className={cn(
            "text-xs truncate leading-snug",
            isActive ? "text-foreground font-medium" : "text-muted-foreground"
          )}
        >
          {conversation.lastMessage
            ? conversation.lastMessage.senderId === currentUserId
              ? `You: ${conversation.lastMessage.content}`
              : conversation.lastMessage.content
            : "No records found."}
        </p>
      </div>
    </button>
  );
}

// This part is in components below, need to ensure they match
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
      className={cn("flex", isOwn ? "justify-end" : "justify-start")}
    >
      <div
        className={cn(
          "max-w-[85%] md:max-w-[70%] flex flex-col",
          isOwn ? "items-end" : "items-start"
        )}
      >
        <div
          className={cn(
            "px-4 py-2.5 text-sm leading-relaxed shadow-sm",
            isOwn
              ? "bg-primary text-white rounded-2xl rounded-tr-none"
              : "bg-white text-foreground border border-border rounded-2xl rounded-tl-none"
          )}
        >
          {content}
        </div>
        <div className="flex items-center gap-1 mt-1.5 select-none opacity-60">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-tighter">
                {time}
            </span>
            {isOwn && (
                <CheckCheck size={14} className={isRead ? "text-blue-500" : "text-muted-foreground"} />
            )}
        </div>
      </div>
    </motion.div>
  );
}
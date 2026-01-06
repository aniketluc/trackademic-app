import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { BellIcon } from "@phosphor-icons/react/dist/csr/Bell";
import { api } from "@/lib/api";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";
import { UserAvatar } from "./user-avatar";
import { useState, useEffect } from "react";

interface Notification {
  id: string;
  type: string;
  content: string;
  isRead: boolean;
  referenceId: string | null;
  createdAt: string;
  sender?: {
    id: string;
    name: string;
    username: string;
    image: string | null;
  };
}

export default function NotificationMenu() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (open) {
      queryClient.refetchQueries({ queryKey: ["notifications"] });
      queryClient.refetchQueries({ queryKey: ["notifications", "unread"] });
    }
  }, [open, queryClient]);

  const { data: notifications = [] } = useQuery<Notification[]>({
    queryKey: ["notifications"],
    queryFn: async () => {
      const res = await api.get("/notifications");
      return res.data;
    },
  });

  const { data: unreadData } = useQuery<{ count: number }>({
    queryKey: ["notifications", "unread"],
    queryFn: async () => {
      const res = await api.get("/notifications/unread-count");
      return res.data;
    },
  });

  const markReadMutation = useMutation({
      mutationFn: async (id: string) => {
          await api.post(`/notifications/${id}/read`);
      },
      onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["notifications"] });
          queryClient.refetchQueries({ queryKey: ["notifications", "unread"] });
      }
  });

  const handleNotificationClick = (n: Notification) => {
    if (!n.isRead) {
      markReadMutation.mutate(n.id);
    }

    setOpen(false);

    // Navigation logic
    switch (n.type) {
      case "connection_request":
        navigate({ to: "/mynetwork" });
        break;
      case "connection_accepted":
        if (n.sender?.username) {
          navigate({
            to: "/profile/$username",
            params: { username: n.sender.username },
          });
        }
        break;
      case "new_message":
        navigate({ to: "/messages" });
        break;
      case "post_like":
      case "post_comment":
      case "post_verified":
      case "post_rejected":
        if (n.referenceId) {
          navigate({
            to: "/post/$postId",
            params: { postId: n.referenceId.toString() },
          });
        }
        break;
      default:
        console.warn("Unknown notification type:", n.type);
    }
  };

  const markAllReadMutation = useMutation({
      mutationFn: async () => {
          await api.post("/notifications/read-all");
      },
      onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["notifications"] });
          queryClient.refetchQueries({ queryKey: ["notifications", "unread"] });
      }
  });

  const unreadCount = unreadData?.count || 0;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="group relative flex flex-col items-center justify-center min-w-16 h-full cursor-pointer transition-colors text-muted-foreground hover:text-black dark:hover:text-white outline-none">
          <div className="relative">
            <BellIcon size={24} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white border-2 border-white dark:border-zinc-950">
                {unreadCount}
              </span>
            )}
          </div>
          <span className="text-[12px] hidden md:block mt-1">
            Notifications
          </span>
        </button>
      </PopoverTrigger>

      <PopoverContent className="w-80 p-0 shadow-xl border-slate-200" align="end">
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <h3 className="font-semibold text-sm">Notifications</h3>
          <button
            onClick={(e) => {
              e.stopPropagation();
              markAllReadMutation.mutate();
            }}
            className="text-xs font-semibold text-muted-foreground hover:text-black"
          >
            Mark all as read
          </button>
        </div>

        <ScrollArea className="h-[300px]">
          {notifications.length > 0 ? (
            <div className="flex flex-col">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => handleNotificationClick(n)}
                  className={`flex gap-3 p-4 transition-colors hover:bg-slate-50 dark:hover:bg-zinc-900 border border-slate-100 last:border-0 cursor-pointer ${
                    !n.isRead ? "bg-blue-50/30 dark:bg-blue-900/10" : ""
                  }`}
                >
                  <UserAvatar 
                      name={n.sender?.name || "System"} 
                      image={n.sender?.image} 
                      className="size-10" 
                  />
                  <div className="flex flex-col gap-1 flex-1">
                    <p className="text-sm leading-snug">
                      <span className="font-semibold">{n.sender?.name || "System"}</span> {n.content}
                    </p>
                    <span className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                  {!n.isRead && (
                    <div className="size-2 rounded-full bg-blue-600 mt-2 shrink-0" />
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No new notifications
            </div>
          )}
        </ScrollArea>

        <div className="p-2 border-t text-center">
          <Link 
            to="/notifications"
            onClick={() => setOpen(false)}
            className="text-xs font-semibold text-muted-foreground hover:text-black w-full py-1 block"
          >
            View all notifications
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
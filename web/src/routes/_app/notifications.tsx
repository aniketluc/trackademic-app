import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/user-avatar";
import { api } from "@/lib/api";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Bell, Check, UserPlus, MessageSquare } from "lucide-react";
import { Loader } from "@/components/loader";
import { formatDistanceToNow } from "date-fns";
import { useEffect } from "react";

export const Route = createFileRoute("/_app/notifications")({
  component: NotificationsPage,
});

interface Notification {
  id: number;
  type: string;
  content: string;
  isRead: boolean;
  createdAt: string;
  referenceId?: number;
  sender?: {
    id: number;
    username?: string;
    name: string;
    image: string | null;
  };
}

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "Notifications | Trackademic";
  }, []);

  const { data: notifications, isLoading } = useQuery<Notification[]>({
    queryKey: ["notifications"],
    queryFn: async () => {
      const res = await api.get("/notifications");
      return res.data;
    },
  });

  const markAllReadMutation = useMutation({
      mutationFn: async () => {
          await api.post("/notifications/read-all");
      },
      onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["notifications"] });
      }
  });

  const markReadMutation = useMutation({
      mutationFn: async (id: number) => {
          await api.post(`/notifications/${id}/read`);
      },
      onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["notifications"] });
      }
  });

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.isRead) {
        markReadMutation.mutate(notification.id);
    }

    switch (notification.type) {
        case 'connection_request':
            navigate({ to: '/mynetwork' });
            break;
        case 'connection_accepted':
            // Ideally navigate to profile, assuming we have username or id
            // Since backend might not send username in the notification sender object (it sends name/image/id usually)
            // We can default to /mynetwork or try to construct profile path if username was available.
            // Let's go to /mynetwork to see the new connection.
            navigate({ to: '/mynetwork' });
            break;
        case 'new_message':
            navigate({ to: '/messages' });
            break;
        case 'post_like':
        case 'post_comment':
            if (notification.referenceId) {
                navigate({ to: '/post/$postId', params: { postId: notification.referenceId.toString() } });
            }
            break;
        default:
            break;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F9F9F8]">
        <Loader />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F9F9F8] text-zinc-900">
      <main className="max-w-4xl mx-auto px-4 py-12">
          <div className="flex items-center justify-between mb-8">
              <h1 className="text-3xl font-serif font-medium">Notifications</h1>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => markAllReadMutation.mutate()}
                disabled={markAllReadMutation.isPending}
              >
                  <Check className="size-4 mr-2" />
                  Mark all as read
              </Button>
          </div>

          <div className="bg-white border border-zinc-200 rounded-lg shadow-sm">
              {notifications && notifications.length > 0 ? (
                  notifications.map((notification) => (
                      <div 
                        key={notification.id} 
                        className={`p-6 border-b border-zinc-100 last:border-0 flex items-start gap-4 transition-colors cursor-pointer ${
                            !notification.isRead ? "bg-blue-50/50" : "hover:bg-zinc-50"
                        }`}
                        onClick={() => handleNotificationClick(notification)}
                      >
                          <div className="mt-1">
                            <UserAvatar 
                                name={notification.sender?.name || "System"} 
                                image={notification.sender?.image} 
                                className="size-10" 
                            />
                          </div>
                          <div className="flex-1">
                              <p className="text-sm text-zinc-900 leading-relaxed">
                                  <span className="font-semibold">{notification.sender?.name || "System"}</span>{" "}
                                  {notification.content}
                              </p>
                              <p className="text-xs text-zinc-400 mt-1 font-medium uppercase tracking-wide">
                                  {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                              </p>
                          </div>
                          <div className="text-zinc-400">
                              {getIconForType(notification.type)}
                          </div>
                          {!notification.isRead && (
                             <div className="size-2 rounded-full bg-blue-600 mt-2 shrink-0" />
                          )}
                      </div>
                  ))
              ) : (
                  <div className="p-12 text-center text-zinc-400">
                      <Bell className="size-12 mx-auto mb-4 opacity-20" />
                      <p className="text-lg font-serif italic">No notifications yet.</p>
                  </div>
              )}
          </div>
      </main>
    </div>
  );
}

function getIconForType(type: string) {
    switch (type) {
        case 'connection_request':
        case 'connection_accepted':
            return <UserPlus size={20} />;
        case 'new_message':
            return <MessageSquare size={20} />;
        default:
            return <Bell size={20} />;
    }
}

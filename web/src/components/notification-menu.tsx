import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { BellIcon } from "@phosphor-icons/react/dist/csr/Bell";
import { useState } from "react";

const initialNotifications = [
  {
    action: "requested review on",
    id: 1,
    target: "PR #42: Feature implementation",
    timestamp: "15m",
    unread: true,
    user: "Chris Tompson",
    avatar: "CT",
  },
  {
    action: "shared",
    id: 2,
    target: "New component library",
    timestamp: "45m",
    unread: true,
    user: "Emma Davis",
    avatar: "ED",
  },
];

export default function NotificationMenu() {
  const [notifications, setNotifications] = useState(initialNotifications);
  const unreadCount = notifications.filter((n) => n.unread).length;

  const handleMarkAllAsRead = () => {
    setNotifications(notifications.map((n) => ({ ...n, unread: false })));
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        {/* Match the NavItem layout from NavHeader */}
        <button className="group relative flex flex-col items-center justify-center min-w-16 h-full cursor-pointer transition-colors text-muted-foreground hover:text-black dark:hover:text-white outline-none">
          <div className="relative">
            <BellIcon size={24} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white border-2 border-white dark:border-zinc-950">
                {unreadCount}
              </span>
            )}
          </div>
          <span className="text-[12px] hidden md:block mt-1">
            Notifications
          </span>

          {/* Optional: Hover indicator similar to active state */}
          <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-black opacity-0 group-hover:opacity-100 transition-opacity" />
        </button>
      </PopoverTrigger>

      <PopoverContent
        className="w-80 p-0 shadow-xl border-slate-200"
        align="end"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <h3 className="font-semibold text-sm">Notifications</h3>
          <button
            onClick={handleMarkAllAsRead}
            className="text-xs text-blue-600 hover:text-blue-800 font-medium transition-colors"
          >
            Mark all as read
          </button>
        </div>

        <ScrollArea className="h-100">
          {notifications.length > 0 ? (
            <div className="flex flex-col">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`flex gap-3 p-4 transition-colors hover:bg-slate-50 dark:hover:bg-zinc-900 border-b border-slate-100 last:border-0 cursor-pointer ${
                    n.unread ? "bg-blue-50/30 dark:bg-blue-900/10" : ""
                  }`}
                >
                  <div className="size-10 rounded-full bg-slate-200 shrink-0 flex items-center justify-center text-xs font-bold">
                    {n.avatar}
                  </div>
                  <div className="flex flex-col gap-1">
                    <p className="text-sm leading-snug">
                      <span className="font-semibold">{n.user}</span> {n.action}{" "}
                      <span className="font-medium text-blue-600">
                        {n.target}
                      </span>
                    </p>
                    <span className="text-xs text-muted-foreground">
                      {n.timestamp}
                    </span>
                  </div>
                  {n.unread && (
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
          <button className="text-xs font-semibold text-muted-foreground hover:text-black w-full py-1">
            View all notifications
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

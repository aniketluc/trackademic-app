import NotificationMenu from "@/components/notification-menu";
import { UserAvatar } from "@/components/user-avatar";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { useUser } from "@/hooks/use-user";
import { ChatCircleDotsIcon } from "@phosphor-icons/react/dist/csr/ChatCircleDots";
import { CompassIcon } from "@phosphor-icons/react/dist/csr/Compass";
import { HouseIcon } from "@phosphor-icons/react/dist/csr/House";
import { UsersIcon } from "@phosphor-icons/react/dist/csr/Users";
import { Link } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useState } from "react";
import { SearchDialog } from "@/components/search-dialog";

const NavHeader = () => {
  const { data: user } = useUser();
  const [searchOpen, setSearchOpen] = useState(false);

  const { data: networkStats } = useQuery({
    queryKey: ["network", "stats"],
    queryFn: async () => {
        const res = await api.get("/network/stats");
        return res.data;
    },
    enabled: !!localStorage.getItem("token"),
    staleTime: 30000, 
  });

  const { data: messagesUnread } = useQuery({
    queryKey: ["messages", "unread", "count"],
    queryFn: async () => {
        const res = await api.get("/messages/unread/count");
        return res.data;
    },
    enabled: !!localStorage.getItem("token"),
    staleTime: 30000,
  });

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-white dark:bg-zinc-900">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        {/* Left: Logo and Search */}
        <div className="flex gap-2 items-center flex-1">
          <div className="size-9 bg-zinc-900 flex items-center justify-center rounded-md shadow-sm">
            <span className="text-white font-serif text-xl italic">Σ</span>
          </div>

          <div 
            className="hidden md:block w-full max-w-70 cursor-pointer"
            onClick={() => setSearchOpen(true)}
          >
            <InputGroup className="bg-slate-100 border-none h-9 rounded-md pointer-events-none">
              <InputGroupAddon className="pl-3 text-muted-foreground">
                <Search size={18} />
              </InputGroupAddon>
              <InputGroupInput
                placeholder="Search"
                className="bg-transparent border-none focus-visible:ring-0 placeholder:text-slate-500"
                readOnly
              />
            </InputGroup>
          </div>
          <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
        </div>

        {/* Center/Right: Navigation */}
        <nav className="flex items-center h-full">
          <ul className="flex items-center h-full sm:gap-4 md:gap-8">
            <NavItem
              to="/"
              icon={(w) => <HouseIcon weight={w} />}
              label="Home"
            />
            <NavItem
              to="/explore"
              icon={(w) => <CompassIcon weight={w} />}
              label="Explore"
            />
            <NavItem
              to="/mynetwork"
              icon={(w) => <UsersIcon weight={w} />}
              label="My Network"
              badge={networkStats?.pendingRequests}
            />

            <NavItem
              to="/messages"
              icon={(w) => <ChatCircleDotsIcon weight={w} />}
              label="Messages"
              badge={messagesUnread?.unreadCount}
            />

            <div className="h-full flex items-center px-2">
              <NotificationMenu />
            </div>

            {/* Profile Dropdown Simulation */}
            {user && (
              <Link
                to="/profile/$username"
                params={{ username: `@${user.username}` }}
                className="flex gap-1 items-center justify-center min-w-16 cursor-pointer border-l pl-4 hover:text-black text-muted-foreground transition-colors"
              >
                <UserAvatar
                  name={user.name}
                  image={user.image}
                  className="size-8 border"
                  fallbackClassName="text-[10px]"
                />
                <span className="text-[12px] hidden sm:block mt-1">Me</span>
              </Link>
            )}
          </ul>
        </nav>
      </div>
    </header>
  );
};

interface NavItemProps {
  to: string;
  // Change icon to a function that receives weight
  icon: (weight: "fill" | "light") => React.ReactNode;
  label: string;
  badge?: number;
}

const NavItem = ({ to, icon, label, badge }: NavItemProps) => {
  return (
    <Link
      to={to}
      // Ensure the Link itself is h-full to anchor the border at the header bottom
      className="h-full"
      children={({ isActive }) => (
        <div
          className={`
            relative flex flex-col items-center justify-center min-w-[72px] h-full cursor-pointer transition-colors
            ${
              isActive
                ? "text-black dark:text-white"
                : "text-muted-foreground hover:text-black dark:hover:text-white"
            }
          `}
        >
          {/* 1. Dynamic Icon Weight: Filled when active */}
          <div className="text-[24px] relative">
            {icon(isActive ? "fill" : "light")}
            {badge !== undefined && badge > 0 && (
              <span className="absolute -top-1 -right-2 bg-red-600 text-white text-[10px] font-bold px-1 rounded-full min-w-4 h-4 flex items-center justify-center">
                {badge > 99 ? "99+" : badge}
              </span>
            )}
          </div>

          <span className="text-[12px] hidden md:block font-medium">
            {label}
          </span>

          {/* 2. Fixed Bottom Border: Anchored to the very bottom of the h-14 header */}
          {isActive && (
            <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-black dark:bg-white" />
          )}
        </div>
      )}
    />
  );
};

export default NavHeader;

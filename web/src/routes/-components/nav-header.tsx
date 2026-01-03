import NotificationMenu from "@/components/notification-menu";
import { SearchDialog } from "@/components/search-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { UserAvatar } from "@/components/user-avatar";
import { useUser } from "@/hooks/use-user";
import { api } from "@/lib/api";
import { ChatCircleDotsIcon } from "@phosphor-icons/react/dist/csr/ChatCircleDots";
import { CompassIcon } from "@phosphor-icons/react/dist/csr/Compass";
import { HouseIcon } from "@phosphor-icons/react/dist/csr/House";
import { UsersIcon } from "@phosphor-icons/react/dist/csr/Users";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Menu, Search } from "lucide-react";
import { useState } from "react";

const NavHeader = () => {
  const { data: user } = useUser();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  const navItems = [
    {
      to: "/",
      icon: (w: "fill" | "light") => <HouseIcon weight={w} />,
      label: "Home",
    },
    {
      to: "/explore",
      icon: (w: "fill" | "light") => <CompassIcon weight={w} />,
      label: "Explore",
    },
    {
      to: "/mynetwork",
      icon: (w: "fill" | "light") => <UsersIcon weight={w} />,
      label: "My Network",
      badge: networkStats?.pendingRequests,
    },
    {
      to: "/messages",
      icon: (w: "fill" | "light") => <ChatCircleDotsIcon weight={w} />,
      label: "Messages",
      badge: messagesUnread?.unreadCount,
    },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-white dark:bg-zinc-900">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
        {/* Left: Logo and Search */}
        <div className="flex gap-2 items-center flex-1 min-w-0">
          <Link to="/" className="relative">
            <img
              src="/trackademic-logo.svg"
              alt="Trackademic"
              className="size-9 min-w-9 rounded-md drop-shadow-md"
            />
            <Badge className="absolute -top-1 -right-4 bg-indigo-500 text-white hover:bg-indigo-500 border-none text-[10px] font-bold uppercase  px-1 h-3.5 rounded-full z-10">
              BETA
            </Badge>
          </Link>

          {/* Desktop Search */}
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

          {/* Mobile Search Trigger */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden text-muted-foreground"
            onClick={() => setSearchOpen(true)}
          >
            <Search size={20} />
          </Button>

          <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
        </div>

        {/* Center/Right: Navigation */}
        <nav className="flex items-center h-full">
          {/* Desktop Navigation */}
          <ul className="hidden sm:flex items-center h-full sm:gap-2 md:gap-4 lg:gap-8">
            {navItems.map((item) => (
              <NavItem
                key={item.to}
                to={item.to}
                icon={item.icon}
                label={item.label}
                badge={item.badge}
              />
            ))}

            <div className="h-full flex items-center px-1">
              <NotificationMenu />
            </div>

            {user && (
              <Link
                to="/profile/$username"
                params={{ username: user.username }}
                className="flex gap-1 items-center justify-center min-w-16 cursor-pointer border-l pl-4 hover:text-black text-muted-foreground transition-colors h-full"
              >
                <div className="flex flex-col items-center justify-center">
                  <UserAvatar
                    name={user.name}
                    image={user.image}
                    className="size-7 border"
                    fallbackClassName="text-[10px]"
                  />
                  <span className="text-[10px] mt-0.5 font-medium">Me</span>
                </div>
              </Link>
            )}
          </ul>

          {/* Mobile Navigation Trigger */}
          <div className="flex sm:hidden items-center gap-2">
            <NotificationMenu />
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground"
                >
                  <Menu size={24} />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[280px] sm:w-[350px] p-0">
                <SheetHeader className="text-left border-b p-6">
                  <SheetTitle className="flex items-center gap-3">
                    <div className="relative">
                      <img
                        src="/trackademic-logo.svg"
                        alt=""
                        className="size-8 rounded-md"
                      />
                      <Badge className="absolute -top-1 -right-4 bg-amber-500 text-black hover:bg-amber-500 border-none text-[8px] font-black uppercase tracking-tighter px-1 h-3.5 rounded-none">
                        BETA
                      </Badge>
                    </div>
                    <span className="font-serif italic text-lg text-zinc-900">
                      Trackademic
                    </span>
                  </SheetTitle>
                </SheetHeader>
                <div className="flex flex-col py-4 px-2">
                  {user && (
                    <Link
                      to="/profile/$username"
                      params={{ username: user.username }}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-4 p-4 mx-2 mb-4 rounded-xl bg-slate-50 border border-slate-100 transition-colors"
                    >
                      <UserAvatar
                        name={user.name}
                        image={user.image}
                        className="size-12 border-2 border-white shadow-sm"
                      />
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold text-sm truncate">
                          {user.name}
                        </span>
                        <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                          View Profile
                        </span>
                      </div>
                    </Link>
                  )}
                  <div className="space-y-1 px-2">
                    {navItems.map((item) => (
                      <MobileNavItem
                        key={item.to}
                        to={item.to}
                        icon={item.icon}
                        label={item.label}
                        badge={item.badge}
                        onClick={() => setMobileMenuOpen(false)}
                      />
                    ))}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </nav>
      </div>
    </header>
  );
};

interface NavItemProps {
  to: string;
  icon: (weight: "fill" | "light") => React.ReactNode;
  label: string;
  badge?: number;
}

const NavItem = ({ to, icon, label, badge }: NavItemProps) => {
  return (
    <Link
      to={to}
      className="h-full"
      children={({ isActive }) => (
        <div
          className={`
            relative flex flex-col items-center justify-center min-w-[64px] md:min-w-[72px] h-full cursor-pointer transition-colors
            ${
              isActive
                ? "text-black dark:text-white"
                : "text-muted-foreground hover:text-black dark:hover:text-white"
            }
          `}
        >
          <div className="text-[22px] md:text-[24px] relative">
            {icon(isActive ? "fill" : "light")}
            {badge !== undefined && badge > 0 && (
              <span className="absolute -top-1 -right-2 bg-red-600 text-white text-[10px] font-bold px-1 rounded-full min-w-4 h-4 flex items-center justify-center">
                {badge > 99 ? "99+" : badge}
              </span>
            )}
          </div>

          <span className="text-[10px] md:text-[12px] hidden sm:block font-medium mt-0.5">
            {label}
          </span>

          {isActive && (
            <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-black dark:bg-white" />
          )}
        </div>
      )}
    />
  );
};

const MobileNavItem = ({
  to,
  icon,
  label,
  badge,
  onClick,
}: NavItemProps & { onClick: () => void }) => {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="flex items-center justify-between w-full p-3 rounded-lg hover:bg-slate-100 transition-colors group"
      activeProps={{ className: "bg-slate-100 text-black font-semibold" }}
    >
      <div className="flex items-center gap-3">
        <div className="text-2xl group-[.active]:text-black text-muted-foreground">
          {icon("light")}
        </div>
        <span className="text-sm">{label}</span>
      </div>
      {badge !== undefined && badge > 0 && (
        <span className="bg-red-600 text-white text-[10px] font-bold px-1.5 rounded-full min-w-5 h-5 flex items-center justify-center">
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </Link>
  );
};

export default NavHeader;

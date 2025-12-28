import NotificationMenu from "@/components/notification-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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

const NavHeader = () => {
  const { data: user } = useUser();

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-white dark:bg-zinc-900">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        {/* Left: Logo and Search */}
        <div className="flex gap-2 items-center flex-1">
          <div className="size-9 bg-zinc-900 flex items-center justify-center rounded-md shadow-sm">
            <span className="text-white font-serif text-xl italic">Σ</span>
          </div>

          <form className="hidden md:block w-full max-w-70">
            <InputGroup className="bg-slate-100 border-none h-9 rounded-md">
              <InputGroupAddon className="pl-3 text-muted-foreground">
                <Search size={18} />
              </InputGroupAddon>
              <InputGroupInput
                placeholder="Search"
                className="bg-transparent border-none focus-visible:ring-0 placeholder:text-slate-500"
              />
            </InputGroup>
          </form>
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
            />

            <NavItem
              to="/messages"
              icon={(w) => <ChatCircleDotsIcon weight={w} />}
              label="Messages"
            />

            <div className="h-full flex items-center px-2">
              <NotificationMenu />
            </div>

            {/* Profile Dropdown Simulation */}
            {user && (
              <Link
                to={`/profile/@${user.username}` as any}
                className="flex gap-1 items-center justify-center min-w-16 cursor-pointer border-l pl-4 hover:text-black text-muted-foreground transition-colors"
              >
                <Avatar className="size-8 border">
                  <AvatarImage
                    src={user.image || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=random`}
                    className="object-cover"
                  />
                  <AvatarFallback className="uppercase">
                    {user.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .substring(0, 2)}
                  </AvatarFallback>
                </Avatar>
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
}

const NavItem = ({ to, icon, label }: NavItemProps) => {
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
          <div className="text-[24px]">{icon(isActive ? "fill" : "light")}</div>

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

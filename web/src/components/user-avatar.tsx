import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface UserAvatarProps {
  name: string;
  image?: string | null;
  className?: string;
  fallbackClassName?: string;
}

export function UserAvatar({ name, image, className, fallbackClassName }: UserAvatarProps) {
  const initials = name
    ? name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .substring(0, 2)
        .toUpperCase()
    : "??";

  const avatarUrl = image || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random`;

  return (
    <Avatar className={className}>
      <AvatarImage src={avatarUrl} alt={name} className="object-cover" />
      <AvatarFallback
        className={cn("font-serif italic bg-zinc-100 text-zinc-500", fallbackClassName)}
      >
        {initials}
      </AvatarFallback>
    </Avatar>
  );
}

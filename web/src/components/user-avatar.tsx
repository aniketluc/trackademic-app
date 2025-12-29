import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

function stringToHslColor(str: string, s = 60, l = 80) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const h = Math.abs(hash) % 360;
  return `hsl(${h}, ${s}%, ${l}%)`;
}

function stringToDarkerColor(str: string, s = 60, l = 30) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    const h = Math.abs(hash) % 360;
    return `hsl(${h}, ${s}%, ${l}%)`;
  }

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

  const bgColor = name ? stringToHslColor(name) : "#e4e4e7"; // zinc-200
  const textColor = name ? stringToDarkerColor(name) : "#3f3f46"; // zinc-700

  return (
    <Avatar className={className}>
      <AvatarImage src={image || undefined} alt={name} className="object-cover" />
      <AvatarFallback
        className={cn("font-bold font-serif", fallbackClassName)}
        style={{ backgroundColor: bgColor, color: textColor }}
      >
        {initials}
      </AvatarFallback>
    </Avatar>
  );
}

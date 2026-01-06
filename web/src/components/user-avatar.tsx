import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { useMemo } from "react";

// Global cache to persist signed URLs across component remounts during the session
const avatarCache: Record<string, string> = {};

function stringToColor(str: string) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  let color = "#";
  for (let i = 0; i < 3; i++) {
    const value = (hash >> (i * 8)) & 0xff;
    color += ("00" + value.toString(16)).substr(-2);
  }
  return color;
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

  // Use a seeded color for UI-avatars to prevent flickering
  const backgroundColor = name ? stringToColor(name).replace("#", "") : "e4e4e7";
  const rawAvatarUrl = image || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=${backgroundColor}&color=fff`;

  const displaySrc = useMemo(() => {
    const getBaseUrl = (url: string) => {
      try {
        const u = new URL(url);
        // For S3 signed URLs, the part before '?' is the stable resource path
        if (u.hostname.includes("amazonaws.com")) {
          return u.origin + u.pathname;
        }
        return url;
      } catch {
        return url;
      }
    };

    const base = getBaseUrl(rawAvatarUrl);
    
    // If we already have a signed URL for this base resource in this session, reuse it.
    // This ensures the browser sees the EXACT same URL string and uses its cache.
    if (!avatarCache[base]) {
      avatarCache[base] = rawAvatarUrl;
    }
    
    return avatarCache[base];
  }, [rawAvatarUrl]);

  return (
    <Avatar className={className}>
      <AvatarImage src={displaySrc} alt={name} className="object-cover" />
      <AvatarFallback
        className={cn("font-serif italic bg-zinc-100 text-zinc-500", fallbackClassName)}
      >
        {initials}
      </AvatarFallback>
    </Avatar>
  );
}

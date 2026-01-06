import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { Search, Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useNavigate } from "@tanstack/react-router";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";

interface SearchResult {
  users: Array<{
    id: string;
    username: string;
    name: string;
    image: string | null;
    headline: string | null;
  }>;
  posts: Array<{
    id: string;
    title: string;
    description: string | null;
    type: string;
    createdAt: string;
    author: {
      username: string;
      name: string;
      image: string | null;
    };
  }>;
}

export function SearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const { data, isLoading } = useQuery<SearchResult>({
    queryKey: ["search", debouncedQuery],
    queryFn: async () => {
      if (!debouncedQuery) return { users: [], posts: [] };
      const res = await api.get(`/search?q=${encodeURIComponent(debouncedQuery)}`);
      return res.data;
    },
    enabled: !!debouncedQuery,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] p-0 gap-0 overflow-hidden top-[20%] translate-y-0">
        <VisuallyHidden>
            <DialogTitle>Search</DialogTitle>
        </VisuallyHidden>
        <div className="flex items-center border-b px-3 h-14">
          <Search className="mr-2 h-5 w-5 shrink-0 opacity-50" />
          <Input
            className="flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none border-none focus-visible:ring-0 placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
            placeholder="Search users and posts..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {isLoading && <Loader2 className="h-4 w-4 animate-spin opacity-50" />}
        </div>
        <div className="max-h-[500px] overflow-y-auto p-2">
          {!query && (
            <div className="py-6 text-center text-sm text-muted-foreground">
              Type to search...
            </div>
          )}

          {query && !isLoading && data?.users.length === 0 && data?.posts.length === 0 && (
             <div className="py-6 text-center text-sm text-muted-foreground">
             No results found.
           </div>
          )}

          {data?.users && data.users.length > 0 && (
            <div className="mb-4">
              <h3 className="px-2 py-2 text-xs font-semibold text-muted-foreground uppercase">
                People
              </h3>
              {data.users.map((user) => (
                <div
                  key={user.id}
                  onClick={() => {
                    navigate({ 
                      to: "/profile/$username", 
                      params: { username: user.username } 
                    });
                    onOpenChange(false);
                  }}
                  className="flex items-center gap-3 px-2 py-2 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md group"
                >
                  <UserAvatar
                    name={user.name}
                    image={user.image}
                    className="size-10"
                  />
                  <div className="flex flex-col overflow-hidden">
                    <span className="font-medium text-sm truncate group-hover:text-primary transition-colors">
                      {user.name}
                    </span>
                    <span className="text-xs text-muted-foreground truncate">
                      @{user.username} {user.headline && `• ${user.headline}`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {data?.posts && data.posts.length > 0 && (
            <div>
               <h3 className="px-2 py-2 text-xs font-semibold text-muted-foreground uppercase">
                Posts
              </h3>
              {data.posts.map((post) => (
                <div
                  key={post.id}
                  onClick={() => {
                    navigate({
                      to: "/post/$postId",
                      params: { postId: post.id.toString() }
                    });
                    onOpenChange(false);
                  }}
                  className="flex items-start gap-3 px-2 py-2 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md group"
                >
                  <div className="mt-0.5">
                      <UserAvatar 
                        name={post.author.name}
                        image={post.author.image}
                        className="size-8"
                      />
                  </div>
                  <div className="flex flex-col overflow-hidden w-full">
                    <div className="flex items-center justify-between w-full">
                        <span className="font-medium text-sm truncate group-hover:text-primary transition-colors">
                        {post.title}
                        </span>
                        <Badge variant="secondary" className="text-[10px] h-4 ml-2 shrink-0">
                            {post.type}
                        </Badge>
                    </div>
                    
                    {post.description && (
                        <span className="text-xs text-muted-foreground truncate max-w-full">
                        {post.description}
                        </span>
                    )}
                     <span className="text-[10px] text-muted-foreground mt-0.5">
                      by {post.author.name}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

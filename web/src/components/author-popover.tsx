import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/user-avatar";
import { api } from "@/lib/api";
import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { MessageSquare, UserPlus, UserMinus } from "lucide-react";
import { InlineLoader } from "@/components/loader";
import { PopoverContent } from "@/components/ui/popover";

interface AuthorPopoverProps {
  author: {
    id: string;
    name: string;
    username: string;
    image?: string | null;
    connections?: number;
    isConnected?: boolean;
  };
  queryKeyToInvalidate?: QueryKey;
}

export function AuthorPopover({ author, queryKeyToInvalidate }: AuthorPopoverProps) {
  const queryClient = useQueryClient();

  const connectMutation = useMutation({
    mutationFn: async () => {
      await api.post(`/network/connect/${author.id}`);
    },
    onSuccess: () => {
      if (queryKeyToInvalidate) {
        queryClient.invalidateQueries({ queryKey: queryKeyToInvalidate });
      }
      queryClient.invalidateQueries({ queryKey: ["network"] });
      // Usually good to invalidate the specific profile too
      queryClient.invalidateQueries({ queryKey: ["profile", `@${author.username}`] });
    },
  });

  return (
    <PopoverContent className="w-80" align="start">
      <div className="flex gap-4">
        <UserAvatar
          name={author.name}
          image={author.image}
          className="h-12 w-12 border border-zinc-200"
          fallbackClassName="text-sm"
        />
        <div className="space-y-1 flex-1">
          <h4 className="text-sm font-semibold">{author.name}</h4>
          <p className="text-xs text-muted-foreground">@{author.username}</p>
          <div className="flex items-center pt-2">
            <span className="text-xs text-muted-foreground">
              <span className="font-bold text-foreground">
                {author.connections || 0}
              </span>{" "}
              Connections
            </span>
          </div>
          
          <div className="flex flex-col gap-2 pt-3">
            {author.isConnected ? (
              <>
                <Button variant="outline" size="sm" className="h-8 text-xs w-full justify-start border-zinc-200" asChild>
                  <Link to="/messages" search={{ userId: author.id }}>
                    <MessageSquare size={12} className="mr-2 text-blue-600" /> Message
                  </Link>
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-8 text-xs w-full justify-start text-zinc-400 hover:text-red-600"
                  onClick={() => connectMutation.mutate()}
                  disabled={connectMutation.isPending}
                >
                  {connectMutation.isPending ? (
                    <div className="w-full flex justify-center">
                        <InlineLoader className="scale-75" />
                    </div>
                  ) : (
                    <>
                        <UserMinus size={12} className="mr-2" />
                        Disconnect
                    </>
                  )}
                </Button>
              </>
            ) : (
              <Button 
                variant="default" 
                size="sm" 
                className="h-8 text-xs w-full justify-start bg-zinc-900 text-white"
                onClick={() => connectMutation.mutate()}
                disabled={connectMutation.isPending}
              >
                {connectMutation.isPending ? (
                    <div className="w-full flex justify-center">
                        <InlineLoader className="scale-75" />
                    </div>
                ) : (
                    <>
                        <UserPlus size={12} className="mr-2" />
                        Connect Peer
                    </>
                )}
              </Button>
            )}
            
            <Button variant="outline" size="sm" className="h-8 text-xs w-full justify-start border-zinc-200" asChild>
              <Link to="/profile/$username" params={{ username: author.username }}>
                View Full Profile
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </PopoverContent>
  );
}
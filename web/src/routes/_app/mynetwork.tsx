import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { UserAvatar } from "@/components/user-avatar";
import type { User } from "@/hooks/use-user";
import { api } from "@/lib/api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Fingerprint, MessageSquare, UserPlus, UserMinus, Check, X } from "lucide-react";
import { Loader, InlineLoader } from "@/components/loader";
import * as React from "react";
import { useMemo } from "react";

export const Route = createFileRoute("/_app/mynetwork")({
  component: MyNetworkPage,
});

interface NetworkUser extends User {
  status: 'pending' | 'accepted';
  isSender: boolean;
}

export default function MyNetworkPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [userToDisconnect, setUserToDisconnect] = React.useState<string | null>(null);

  React.useEffect(() => {
    document.title = "Network | Trackademic";
    queryClient.refetchQueries({ queryKey: ["network", "stats"] });
  }, [queryClient]);

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["network", "stats"],
    queryFn: async () => {
      const res = await api.get("/network/stats");
      return res.data;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchOnWindowFocus: false,
  });

  const { data: suggestions, isLoading: suggestionsLoading } = useQuery<User[]>({
    queryKey: ["network", "suggestions"],
    queryFn: async () => {
      const res = await api.get("/network/suggestions");
      return res.data;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchOnWindowFocus: false,
  });

  const { data: connections, isLoading: connectionsLoading } = useQuery<NetworkUser[]>({
    queryKey: ["network", "connections"],
    queryFn: async () => {
      const res = await api.get("/network/connections");
      return res.data;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchOnWindowFocus: false,
  });

  const connectMutation = useMutation({
    mutationFn: async (userId: string) => {
      await api.post(`/network/connect/${userId}`);
    },
    onMutate: async (targetUserId) => {
      await queryClient.cancelQueries({ queryKey: ["network"] });
      const previousConnections = queryClient.getQueryData<NetworkUser[]>(["network", "connections"]);
      const previousSuggestions = queryClient.getQueryData<User[]>(["network", "suggestions"]);

      // Update connections optimistically if the user is already there
      queryClient.setQueryData<NetworkUser[]>(["network", "connections"], (old) => {
        if (!old) return old;
        const exists = old.find(u => u.id === targetUserId);
        if (exists) {
          return old.map(u => {
            if (u.id === targetUserId) {
              if (u.status === 'accepted') return { ...u, status: 'none' as NetworkUser["status"] }; // Will be removed by memo filter
              if (u.status === 'pending' && u.isSender) return { ...u, status: 'none' as NetworkUser["status"] }; // Cancel request
              return { ...u, status: 'accepted', isSender: false }; // Accept incoming
            }
            return u;
          });
        }
        return old;
      });

      // Update suggestions (if connecting for first time)
      queryClient.setQueryData<User[]>(["network", "suggestions"], (old) => {
        if (!old) return old;
        return old.filter(u => u.id !== targetUserId);
      });

      return { previousConnections, previousSuggestions };
    },
    onError: (_err, _variables, context) => {
      if (context?.previousConnections) queryClient.setQueryData(["network", "connections"], context.previousConnections);
      if (context?.previousSuggestions) queryClient.setQueryData(["network", "suggestions"], context.previousSuggestions);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["network"] });
      queryClient.refetchQueries({ queryKey: ["network", "stats"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
  });

  const respondMutation = useMutation({
      mutationFn: async ({ userId, action }: { userId: string; action: 'accept' | 'reject' }) => {
          await api.post(`/network/respond/${userId}`, { action });
      },
      onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["network"] });
          queryClient.refetchQueries({ queryKey: ["network", "stats"] });
      }
  });

  const { receivedRequests, sentRequests, activeConnections } = useMemo(() => {
    const received: NetworkUser[] = [];
    const sent: NetworkUser[] = [];
    const active: NetworkUser[] = [];

    connections?.forEach((user) => {
      if (user.status === "accepted") active.push(user);
      else if (user.status === "pending") {
        if (user.isSender) sent.push(user);
        else received.push(user);
      }
    });

    return { receivedRequests: received, sentRequests: sent, activeConnections: active };
  }, [connections]);

  const isLoading = statsLoading || suggestionsLoading || connectionsLoading;

  const handleDisconnect = () => {
    if (userToDisconnect) {
      connectMutation.mutate(userToDisconnect);
      setUserToDisconnect(null);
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
      <ConfirmDialog 
        open={userToDisconnect !== null}
        onOpenChange={(open) => !open && setUserToDisconnect(null)}
        onConfirm={handleDisconnect}
        isLoading={connectMutation.isPending}
        title="Disconnect Peer"
        description="Are you sure you want to disconnect from this peer? This will remove your mutual connection."
        confirmText="Disconnect"
      />
      <div className="border-b border-zinc-200 bg-white/50 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 min-h-24 py-6 md:py-0 flex flex-wrap items-center gap-8 md:gap-16">
          <header className="flex flex-wrap gap-8 md:gap-12 items-end">
            <NetworkStat label="Colleagues" value={stats?.colleagues?.toString() || "0"} />
            <NetworkStat label="Pending Requests" value={stats?.pendingRequests?.toString() || "0"} highlight />
            <NetworkStat label="Co-Authors" value={stats?.coAuthors?.toString() || "0"} />
          </header>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 py-8 md:py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-start">
          <aside className="md:col-span-3 space-y-10 md:sticky md:top-28 order-2 md:order-1">
            <section className="p-6 bg-zinc-900 text-zinc-100 rounded-none shadow-2xl">
              <Fingerprint className="size-8 mb-4 text-zinc-700" />
              <p className="text-[14px] font-bold uppercase tracking-wide leading-relaxed">
                Institutional Verify:{" "}
                <span className="text-green-500 underline underline-offset-4 decoration-green-500/30">
                  Active
                </span>
              </p>
              <p className="text-[14px] text-zinc-400 mt-2">
                Your credentials as a PI are visible to verified colleagues.
              </p>
            </section>
          </aside>

          <div className="md:col-span-9 space-y-8">
            
            {/* Received Requests */}
            {receivedRequests.length > 0 && (
                <section className="space-y-4">
                    <h3 className="text-[10px] font-bold uppercase tracking-[0.3em] text-zinc-400 px-6">
                        Received Requests
                    </h3>
                    <div className="bg-white border border-zinc-200 rounded-md">
                        {receivedRequests.map(user => (
                            <RequestRow
                                key={user.id}
                                user={user}
                                onAccept={() => respondMutation.mutate({ userId: user.id, action: 'accept' })}
                                onReject={() => respondMutation.mutate({ userId: user.id, action: 'reject' })}
                                isPending={respondMutation.isPending}
                            />
                        ))}
                    </div>
                </section>
            )}

            {/* Sent Requests */}
            {sentRequests.length > 0 && (
                <section className="space-y-4">
                    <h3 className="text-[10px] font-bold uppercase tracking-[0.3em] text-zinc-400 px-6">
                        Sent Requests
                    </h3>
                    <div className="bg-white border border-zinc-200 rounded-md">
                        {sentRequests.map(user => (
                            <PeerRow
                                key={user.id}
                                user={user}
                                status="pending"
                                onConnect={() => connectMutation.mutate(user.id)}
                                isPending={connectMutation.isPending && connectMutation.variables === user.id}
                            />
                        ))}
                    </div>
                </section>
            )}

            {/* Connections Section */}
            {activeConnections.length > 0 && (
              <section className="space-y-4">
                <h3 className="text-[10px] font-bold uppercase tracking-[0.3em] text-zinc-400 px-6">
                  My Network / Connected Peers
                </h3>
                <div className="bg-white border border-zinc-200 rounded-md">
                  {activeConnections.map((user) => (
                    <PeerRow
                      key={user.id}
                      user={user}
                      status="accepted"
                      onConnect={() => setUserToDisconnect(user.id)}
                      onMessage={() => navigate({ to: '/messages', search: { userId: user.id } })}
                      isPending={connectMutation.isPending && connectMutation.variables === user.id}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Suggestions Section */}
            <section className="space-y-4">
              <h3 className="text-[10px] font-bold uppercase tracking-[0.3em] text-zinc-400 px-6">
                Registry Index / Recommended for You
              </h3>
              <div className="bg-white border border-zinc-200 rounded-md">
                {suggestions && suggestions.length > 0 ? (
                  suggestions.map((user) => (
                    <PeerRow
                      key={user.id}
                      user={user} // This is regular User, treat as status='none'
                      status="none"
                      onConnect={() => connectMutation.mutate(user.id)}
                      isPending={connectMutation.isPending && connectMutation.variables === user.id}
                    />
                  ))
                ) : (
                  <div className="p-12 text-center text-zinc-400 italic font-serif">
                    No new investigators found in your sector.
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}

function NetworkStat({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="flex flex-col">
      <p className="text-[10px] uppercase font-bold text-zinc-400 tracking-widest mb-1">
        {label}
      </p>
      <p
        className={`text-4xl font-serif italic leading-none ${
          highlight ? "text-blue-600" : "text-zinc-900"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function RequestRow({

    user,

    onAccept,

    onReject,

    isPending

}: {

    user: User;

    onAccept: () => void;

    onReject: () => void;

    isPending: boolean;

}) {

    return (

        <div className="flex flex-col sm:flex-row sm:items-center p-4 md:p-6 hover:bg-zinc-50/50 transition-all border-b border-zinc-100 last:border-0 group gap-4">

            <div className="flex-1 flex items-center gap-4">

                <UserAvatar name={user.name} image={user.image} className="size-11" fallbackClassName="text-xs" />

                <div className="min-w-0">

                    <h3 className="font-serif text-lg leading-tight group-hover:underline decoration-zinc-300 underline-offset-4 cursor-pointer truncate">

                        {user.name}

                    </h3>

                    <p className="text-[10px] text-zinc-400 uppercase tracking-wide italic font-medium truncate">

                        {user.location || "Unknown Institution"}

                    </p>

                </div>

            </div>

            <div className="flex gap-2 self-end sm:self-center">

                <Button 

                    size="sm" 

                    onClick={onAccept} 

                    disabled={isPending}

                    className="bg-black text-white hover:bg-zinc-800 text-[10px] h-8 px-3"

                >

                    {isPending ? <InlineLoader className="scale-75" /> : (

                        <>

                            <Check size={14} className="mr-2" />

                            Accept

                        </>

                    )}

                </Button>

                <Button 

                    size="sm" 

                    variant="ghost" 

                    onClick={onReject} 

                    disabled={isPending}

                    className="text-zinc-500 hover:text-red-600 h-8 w-8 p-0"

                >

                    <X size={14} />

                </Button>

            </div>

        </div>

    )

}



function PeerRow({

  user,

  status,

  onConnect,

  onMessage,

  isPending

}: {

  user: User;

  status: 'none' | 'pending' | 'accepted' | 'pending_sent' | 'pending_received';

  onConnect: () => void;

  onMessage?: () => void;

  isPending: boolean;

}) {

  return (

    <div className="flex flex-col sm:flex-row sm:items-center p-4 md:p-6 hover:bg-zinc-50/50 transition-all border-b border-zinc-100 last:border-0 group gap-4">

      <div className="flex-1 flex items-center gap-4">

        <UserAvatar name={user.name} image={user.image} className="size-11" fallbackClassName="text-xs" />

        <div className="min-w-0">

          <h3 className="font-serif text-lg leading-tight group-hover:underline decoration-zinc-300 underline-offset-4 cursor-pointer truncate">

            {user.name}

          </h3>

          <p className="text-[10px] text-zinc-400 uppercase tracking-wide italic font-medium truncate">

            {user.location || "Unknown Institution"}

          </p>

        </div>

      </div>



      <div className="hidden lg:block w-1/3">

        <span className="text-xs font-bold uppercase tracking-tighter text-zinc-500 bg-zinc-100 px-2 py-1">

          Academic Peer

        </span>

      </div>



      <div className="flex justify-end gap-2 self-end sm:self-center">

        {status === 'accepted' ? (

          <>

            <TooltipProvider>

              <Tooltip>

                <TooltipTrigger asChild>

                 <Button 

                    variant="ghost" 

                    size="icon" 

                    className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 size-8"

                    onClick={onMessage}

                 >

                     <MessageSquare size={16} />

                   </Button>

                </TooltipTrigger>

                <TooltipContent className="rounded-none bg-zinc-900 text-[10px] uppercase tracking-widest">

                  <p>Send Message</p>

                </TooltipContent>

              </Tooltip>

            </TooltipProvider>

            

            <TooltipProvider>

              <Tooltip>

                <TooltipTrigger asChild>

                  <Button 

                    variant="ghost" 

                    size="icon" 

                    className="text-zinc-400 hover:text-red-600 hover:bg-red-50 size-8"

                    onClick={onConnect}

                    disabled={isPending}

                  >

                    {isPending ? <InlineLoader className="scale-75" /> : <UserMinus size={16} />}

                  </Button>

                </TooltipTrigger>

                <TooltipContent className="rounded-none bg-zinc-900 text-[10px] uppercase tracking-widest">

                  <p>Disconnect</p>

                </TooltipContent>

              </Tooltip>

            </TooltipProvider>

          </>

        ) : status === 'pending' || status === 'pending_sent' ? (

             <Button

                variant="outline"

                className="h-8 px-4 text-[10px] font-bold uppercase tracking-wide transition-all bg-zinc-100 text-zinc-500"

                onClick={onConnect}

                disabled={isPending}

            >

                {isPending ? <InlineLoader className="scale-75" /> : "Requested"}

            </Button>

        ) : status === 'pending_received' ? (

          <Button

            onClick={onConnect}

            disabled={isPending}

            className="h-8 px-4 text-[10px] font-bold uppercase tracking-wide bg-blue-600 text-white hover:bg-blue-700"

          >

            {isPending ? (

              <InlineLoader className="scale-75 white-loader" />

            ) : (

              <>

                <Check size={14} className="mr-2" />

                Accept

              </>

            )}

          </Button>

        ) : (

          <Button

            variant="outline"

            className="h-8 px-4 text-[10px] font-bold uppercase tracking-wide transition-all hover:bg-zinc-900 hover:text-white"

            onClick={onConnect}

            disabled={isPending}

          >

            {isPending ? (

              <InlineLoader className="scale-75" />

            ) : (

              <>

                <UserPlus size={14} className="mr-2" />

                Connect

              </>

            )}

          </Button>

        )}

      </div>

    </div>

  );

}

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { Fingerprint, MessageSquare, UserPlus, UserMinus, Check, X, FlaskConical, Plus, Search, Globe, Lock, ArrowRight, Library, Sparkles, Users } from "lucide-react";
import { Loader, InlineLoader } from "@/components/loader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import * as React from "react";
import { useMemo, useState } from "react";
import CreateLabDialog from "@/components/createlab-dialog";

export const Route = createFileRoute("/_app/mynetwork")({
  component: MyNetworkPage,
});

interface NetworkUser extends User {
  status: 'pending' | 'accepted';
  isSender: boolean;
}

interface Lab {
    id: string;
    name: string;
    description: string;
    department: string;
    isPrivate: boolean;
    memberCount: number;
    isMember: boolean;
    createdAt: string;
}

export default function MyNetworkPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [userToDisconnect, setUserToDisconnect] = React.useState<string | null>(null);
  const [labSearchQuery, setLabSearchQuery] = useState("");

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

  const { data: labs, isLoading: labsLoading } = useQuery<Lab[]>({
    queryKey: ["labs"],
    queryFn: async () => {
        const response = await api.get("/labs");
        return response.data;
    }
  });

  const connectMutation = useMutation({
    mutationFn: async (userId: string) => {
      await api.post(`/network/connect/${userId}`);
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

  const joinLabMutation = useMutation({
    mutationFn: async (labId: string) => {
        const response = await api.post(`/labs/${labId}/join`);
        return response.data;
    },
    onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["labs"] });
        toast({
            title: "Joined Lab",
            description: "You are now a member of this research group."
        });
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

  const filteredLabs = labs?.filter(lab => 
    lab.name.toLowerCase().includes(labSearchQuery.toLowerCase()) ||
    lab.department?.toLowerCase().includes(labSearchQuery.toLowerCase())
  );

  const isLoading = statsLoading || suggestionsLoading || connectionsLoading || labsLoading;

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
    <div className="min-h-screen bg-[#F9F9F8] text-zinc-900 font-sans">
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
          <header className="flex flex-wrap gap-8 md:gap-12 items-end py-6">
            <NetworkStat label="Colleagues" value={stats?.colleagues?.toString() || "0"} />
            <NetworkStat label="Pending Requests" value={stats?.pendingRequests?.toString() || "0"} highlight />
            <NetworkStat label="Research Labs" value={labs?.length?.toString() || "0"} />
          </header>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 py-8 md:py-12">
        <Tabs defaultValue="peers" className="w-full">
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
                <TabsList className="bg-transparent h-auto p-0 gap-8 border-b border-zinc-200 w-full md:w-auto justify-start rounded-none">
                    <TabsTrigger value="peers" className="rounded-none border-b-2 border-transparent data-[state=active]:border-zinc-900 data-[state=active]:bg-transparent data-[state=active]:shadow-none px-0 pb-4 font-bold uppercase text-[10px] tracking-widest text-zinc-400 transition-all">
                        Connected Peers
                    </TabsTrigger>
                    <TabsTrigger value="labs" className="rounded-none border-b-2 border-transparent data-[state=active]:border-zinc-900 data-[state=active]:bg-transparent data-[state=active]:shadow-none px-0 pb-4 font-bold uppercase text-[10px] tracking-widest text-zinc-400 transition-all">
                        Research Labs
                    </TabsTrigger>
                </TabsList>

                <div className="flex gap-3 h-9">
                    <TabsContent value="labs" className="mt-0 flex gap-3">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3 text-zinc-400" />
                            <Input 
                                placeholder="Search labs..." 
                                className="pl-8 h-9 w-48 bg-white border-zinc-200 text-xs rounded-md"
                                value={labSearchQuery}
                                onChange={(e) => setLabSearchQuery(e.target.value)}
                            />
                        </div>
                        <CreateLabDialog 
                            trigger={
                                <Button className="bg-zinc-900 text-white hover:bg-zinc-800 gap-2 text-[10px] uppercase font-bold tracking-wider h-9 shadow-sm">
                                    <Plus size={14} /> Establish Lab
                                </Button>
                            }
                        />
                    </TabsContent>
                </div>
            </div>

            <TabsContent value="peers" className="mt-0">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-start">
                    <aside className="md:col-span-3 space-y-10 md:sticky md:top-28 order-2 md:order-1">
                        <section className="p-6 bg-zinc-900 text-zinc-100 rounded-md shadow-2xl">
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

                        <section className="bg-zinc-100 p-6 space-y-4 rounded-md">
                            <div className="flex items-center gap-2 text-zinc-900">
                                <Library size={16} />
                                <h3 className="text-[10px] font-bold uppercase tracking-widest">
                                Network Ethics
                                </h3>
                            </div>
                            <p className="text-xs text-zinc-600 italic font-serif leading-relaxed">
                            "Collaboration is the primary catalyst for academic breakthroughs. Maintain integrity in all peer discourse."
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
                                user={user}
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
            </TabsContent>

            <TabsContent value="labs" className="mt-0">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-start">
                    <aside className="md:col-span-3 space-y-10 md:sticky md:top-28 order-2 md:order-1">
                        <section className="bg-zinc-900 text-zinc-100 p-6 space-y-4 rounded-md shadow-xl shadow-zinc-200/50">
                            <div className="flex items-center gap-2">
                                <Sparkles size={16} className="text-blue-400" />
                                <h3 className="text-[10px] font-bold uppercase tracking-widest">
                                Lab Insights
                                </h3>
                            </div>
                            <p className="text-xs text-zinc-400 italic font-serif leading-relaxed">
                                "Labs with 3+ members see a 40% increase in peer-review readiness."
                            </p>
                        </section>
                    </aside>

                    <div className="md:col-span-9 space-y-8">
                        <h3 className="text-[10px] font-bold uppercase tracking-[0.3em] text-zinc-400 px-6">
                            Registry Index / Available Laboratories
                        </h3>
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {filteredLabs?.map((lab) => (
                                <div key={lab.id} className="bg-white border border-zinc-200 p-6 rounded-md shadow-sm hover:shadow-md transition-all flex flex-col justify-between group">
                                    <div>
                                        <div className="flex justify-between items-start mb-4">
                                            <div className="p-2 bg-zinc-50 rounded-md text-zinc-400 group-hover:text-blue-600 transition-colors">
                                                <FlaskConical size={20} />
                                            </div>
                                            {lab.isPrivate ? (
                                                <div className="flex items-center gap-1 text-[9px] font-bold uppercase text-zinc-400 bg-zinc-100 px-2 py-0.5 rounded-full">
                                                    <Lock size={10} /> Private
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-1 text-[9px] font-bold uppercase text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                                                    <Globe size={10} /> Open
                                                </div>
                                            )}
                                        </div>
                                        <h3 className="text-xl font-serif italic mb-2 group-hover:text-blue-900 transition-colors">{lab.name}</h3>
                                        <p className="text-[10px] font-bold uppercase text-zinc-400 tracking-widest mb-3">{lab.department}</p>
                                        <p className="text-xs text-zinc-600 line-clamp-3 leading-relaxed mb-6 italic">
                                            "{lab.description || "No mission statement provided."}"
                                        </p>
                                    </div>

                                    <div className="flex items-center justify-between pt-4 border-t border-zinc-50">
                                        <div className="flex items-center gap-2 text-zinc-500">
                                            <Users size={14} />
                                            <span className="text-xs font-bold uppercase tracking-tighter">{lab.memberCount} Members</span>
                                        </div>
                                        
                                        {lab.isMember ? (
                                            <Button size="sm" variant="ghost" className="text-[10px] font-bold uppercase tracking-wider h-8" asChild>
                                                <Link to="/mynetwork/labs/$labId" params={{ labId: lab.id }}>
                                                    Enter Lab <ArrowRight size={14} className="ml-1.5" />
                                                </Link>
                                            </Button>
                                        ) : (
                                            <Button 
                                                size="sm" 
                                                variant="outline" 
                                                className="text-[10px] font-bold uppercase tracking-wider h-8 rounded-md"
                                                onClick={() => joinLabMutation.mutate(lab.id)}
                                                disabled={joinLabMutation.isPending || (lab.isPrivate && !lab.isMember)}
                                            >
                                                {lab.isPrivate ? "Invite Only" : "Join Group"}
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                        {(!filteredLabs || filteredLabs.length === 0) && (
                            <div className="text-center py-20 bg-white border border-dashed border-zinc-200 rounded-md">
                                <p className="text-zinc-400 font-serif italic">No research groups found matching your inquiry.</p>
                            </div>
                        )}
                    </div>
                </div>
            </TabsContent>
        </Tabs>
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
  isPending,
}: {
  user: User;
  onAccept: () => void;
  onReject: () => void;
  isPending: boolean;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center p-4 md:p-6 hover:bg-zinc-50/50 transition-all border-b border-zinc-100 last:border-0 group gap-4">
      <div className="flex-1 flex items-center gap-4">
        <UserAvatar
          name={user.name}
          image={user.image}
          className="size-11"
          fallbackClassName="text-xs"
        />
        <div className="min-w-0">
          <Popover>
            <PopoverTrigger asChild>
              <h3 className="font-serif text-lg leading-tight group-hover:underline decoration-zinc-300 underline-offset-4 cursor-pointer truncate">
                {user.name}
              </h3>
            </PopoverTrigger>
            <PopoverContent className="w-80" align="start">
              <div className="flex gap-4">
                <UserAvatar
                  name={user.name}
                  image={user.image}
                  className="h-12 w-12 border border-zinc-200"
                  fallbackClassName="text-sm"
                />
                <div className="space-y-1">
                  <h4 className="text-sm font-semibold">{user.name}</h4>
                  <p className="text-xs text-muted-foreground">
                    @{user.username}
                  </p>
                  <div className="flex items-center pt-2">
                    <span className="text-xs text-muted-foreground">
                      <span className="font-bold text-foreground">
                        {user.connections || 0}
                      </span>{" "}
                      Connections
                    </span>
                  </div>
                  <div className="pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs w-full"
                      asChild
                    >
                      <Link
                        to="/profile/$username"
                        params={{
                          username: user.username || "unknown",
                        }}
                      >
                        View Profile
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            </PopoverContent>
          </Popover>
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
          className="bg-black text-white hover:bg-zinc-800 text-[10px] h-8 px-3 rounded-md"
        >
          {isPending ? (
            <InlineLoader className="scale-75" />
          ) : (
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
  );
}

function PeerRow({
  user,
  status,
  onConnect,
  onMessage,
  isPending,
}: {
  user: User;
  status: "none" | "pending" | "accepted" | "pending_sent" | "pending_received";
  onConnect: () => void;
  onMessage?: () => void;
  isPending: boolean;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center p-4 md:p-6 hover:bg-zinc-50/50 transition-all border-b border-zinc-100 last:border-0 group gap-4">
      <div className="flex-1 flex items-center gap-4">
        <UserAvatar
          name={user.name}
          image={user.image}
          className="size-11"
          fallbackClassName="text-xs"
        />
        <div className="min-w-0">
          <Popover>
            <PopoverTrigger asChild>
              <h3 className="font-serif text-lg leading-tight group-hover:underline decoration-zinc-300 underline-offset-4 cursor-pointer truncate">
                {user.name}
              </h3>
            </PopoverTrigger>
            <PopoverContent className="w-80" align="start">
              <div className="flex gap-4">
                <UserAvatar
                  name={user.name}
                  image={user.image}
                  className="h-12 w-12 border border-zinc-200"
                  fallbackClassName="text-sm"
                />
                <div className="space-y-1">
                  <h4 className="text-sm font-semibold">{user.name}</h4>
                  <p className="text-xs text-muted-foreground">
                    @{user.username}
                  </p>
                  <div className="flex items-center pt-2">
                    <span className="text-xs text-muted-foreground">
                      <span className="font-bold text-foreground">
                        {user.connections || 0}
                      </span>{" "}
                      Connections
                    </span>
                  </div>
                  <div className="pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs w-full"
                      asChild
                    >
                      <Link
                        to="/profile/$username"
                        params={{
                          username: user.username || "unknown",
                        }}
                      >
                        View Profile
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            </PopoverContent>
          </Popover>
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
        {status === "accepted" ? (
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
                    {isPending ? (
                      <InlineLoader className="scale-75" />
                    ) : (
                      <UserMinus size={16} />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent className="rounded-none bg-zinc-900 text-[10px] uppercase tracking-widest">
                  <p>Disconnect</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </>
        ) : status === "pending" || status === "pending_sent" ? (
          <Button
            variant="outline"
            className="h-8 px-4 text-[10px] font-bold uppercase tracking-wide transition-all bg-zinc-100 text-zinc-500 rounded-md"
            onClick={onConnect}
            disabled={isPending}
          >
            {isPending ? <InlineLoader className="scale-75" /> : "Requested"}
          </Button>
        ) : status === "pending_received" ? (
          <Button
            onClick={onConnect}
            disabled={isPending}
            className="h-8 px-4 text-[10px] font-bold uppercase tracking-wide bg-blue-600 text-white hover:bg-blue-700 rounded-md"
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
            className="h-8 px-4 text-[10px] font-bold uppercase tracking-wide transition-all hover:bg-zinc-900 hover:text-white rounded-md"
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

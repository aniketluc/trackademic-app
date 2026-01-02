import { ConfirmDialog } from "@/components/confirm-dialog";
import CreatePostDialog from "@/components/createpost-dialog";
import { EditProfileDialog } from "@/components/edit-profile-dialog";
import { InlineLoader, Loader } from "@/components/loader";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UserAvatar } from "@/components/user-avatar";
import { useUser, type Post, type User } from "@/hooks/use-user";
import { api } from "@/lib/api";
import { useMutation, useQuery, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AxiosError } from "axios";
import {
  Bookmark,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  Heart,
  Lock,
  LogOut,
  MapPin,
  MessageSquare,
  MoreVertical,
  Pencil,
  ShieldX,
  Trash2,
  UserIcon,
  UserMinus,
  UserPlus,
} from "lucide-react";
import * as React from "react";
import { useRef, type ChangeEvent, useMemo } from "react";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";

export const Route = createFileRoute("/_app/profile/$username")({
  component: ProfilePage,
});

function getLastActiveText(dateString?: string) {
  if (!dateString) return "Offline";
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (seconds < 300) return "Online";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

interface ProfileData {
  user: User;
  activities: Activity[];
  stats?: {
    impactScore: number;
    totalPosts: number;
    publicPosts: number;
    verifiedPosts: number;
  };
}

interface Activity {
  type: "liked" | "saved";
  createdAt: string;
  post: Post;
}

function ProfilePage() {
  const { username } = Route.useParams();
  const { data: currentUser } = useUser();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const cleanUsername = username.startsWith("@")
    ? username.substring(1)
    : username;

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("image", file);
      const response = await api.post("/profile/avatar", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile", username] });
    },
  });

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      uploadMutation.mutate(e.target.files[0]);
    }
  };

  const {
    data: profileData,
    isLoading: isProfileLoading,
    isError,
    error,
  } = useQuery<ProfileData>({
    queryKey: ["profile", username],
    queryFn: async () => {
      const isMe = currentUser?.username === cleanUsername;
      const endpoint = isMe ? "/profile/me" : `/profile/${cleanUsername}`;

      const response = await api.get(endpoint);
      return response.data;
    },
    enabled: !!currentUser, // Wait for current user to be loaded
    retry: 1,
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchOnWindowFocus: false,
  });

  // Infinite Query for Posts
  const {
    data: postsData,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading: isPostsLoading,
  } = useInfiniteQuery({
    queryKey: ["profile-posts", username],
    queryFn: async ({ pageParam = 1 }) => {
      const response = await api.get(`/profile/${cleanUsername}/posts?page=${pageParam}&limit=10`);
      return response.data;
    },
    getNextPageParam: (lastPage: any) => {
      return lastPage.meta.currentPage < lastPage.meta.totalPages
        ? lastPage.meta.currentPage + 1
        : undefined;
    },
    initialPageParam: 1,
    refetchOnWindowFocus: false,
    enabled: !!profileData, // Fetch posts only after profile is loaded
  });

  const posts = useMemo(() => {
    return postsData?.pages.flatMap((page: any) => page.data) || [];
  }, [postsData]);

  const loadMoreRef = useInfiniteScroll(
    () => {
      if (hasNextPage) fetchNextPage();
    },
    isFetchingNextPage || !hasNextPage
  );

  const connectMutation = useMutation({
    mutationFn: async (userId: number) => {
      await api.post(`/network/connect/${userId}`);
    },
    onMutate: async () => {
      // Cancel any outgoing refetches (so they don't overwrite our optimistic update)
      await queryClient.cancelQueries({ queryKey: ["profile", username] });

      // Snapshot the previous value
      const previousProfile = queryClient.getQueryData(["profile", username]);

      // Optimistically update to the new value
      queryClient.setQueryData(
        ["profile", username],
        (old: ProfileData | undefined) => {
          if (!old) return old;

          let nextStatus: User["connectionStatus"] = "none";
          const current = old.user.connectionStatus;

          if (current === "none") nextStatus = "pending_sent";
          else if (current === "pending_sent") nextStatus = "none";
          else if (current === "pending_received") nextStatus = "accepted";
          else if (current === "accepted") nextStatus = "none";

          return {
            ...old,
            user: {
              ...old.user,
              connectionStatus: nextStatus,
            },
          };
        }
      );

      return { previousProfile };
    },
    onError: (_err, _variables, context) => {
      if (context?.previousProfile) {
        queryClient.setQueryData(
          ["profile", username],
          context.previousProfile
        );
      }
    },
    onSettled: () => {
      // Invalidate everything to sync with server
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["network"] });
    },
  });

  const [isDownloadingCV, setIsDownloadingCV] = React.useState(false);

  const handleDownloadCV = async () => {
    try {
      setIsDownloadingCV(true);
      const response = await api.get("/cv/export", { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `cv_${username}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error("Failed to download CV", error);
    } finally {
      setIsDownloadingCV(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    queryClient.clear();
    navigate({ to: "/login" });
  };

  if (isProfileLoading) {
    return (
      <div className="min-h-screen bg-[#FDFDFC] flex items-center justify-center">
        <Loader />
      </div>
    );
  }

  if (isError || !profileData || !profileData.user) {
    return (
      <div className="min-h-screen bg-[#FDFDFC] flex items-center justify-center p-8">
        <div className="max-w-md text-center space-y-4">
          <h2 className="text-xl font-serif italic text-zinc-900">
            Investigator Not Found
          </h2>
          <p className="text-sm text-zinc-500">
            Could not retrieve profile for{" "}
            <span className="font-mono text-zinc-700">@{username}</span>.
          </p>
          {isError && (
            <p className="text-xs text-red-500 bg-red-50 p-2 rounded border border-red-100">
              Error:{" "}
              {(error as AxiosError<{ message: string }>)?.response?.data
                ?.message || (error as Error).message}
            </p>
          )}
          <Button variant="outline" onClick={() => navigate({ to: "/" })}>
            Return to Home
          </Button>
        </div>
      </div>
    );
  }

  const { user: profileUser, activities } = profileData;
  const isOwnProfile = currentUser?.username === profileUser.username;

  React.useEffect(() => {
    if (profileUser) {
      document.title = `${profileUser.name} (@${profileUser.username}) | Trackademic`;
    }
  }, [profileUser]);

  return (
    <main className="min-h-screen bg-[#FDFDFC] text-foreground font-sans">
      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* HEADER: MATCHING HOME/MESSAGES TOP BAR STYLE */}
        <section className="grid grid-cols-12 gap-8 border-b border-zinc-200 pb-12 mb-12">
          <div className="col-span-3">
            <div className="aspect-square bg-zinc-100 border border-zinc-200 relative group">
              <UserAvatar
                name={profileUser.name}
                image={profileUser.image}
                className="w-full h-full rounded-none"
                fallbackClassName="text-4xl rounded-none"
              />

              {/* EDIT PROFILE PIC */}
              {isOwnProfile && (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer z-10"
                >
                  {uploadMutation.isPending ? (
                    <InlineLoader className="white-loader" />
                  ) : (
                    <Pencil size={24} className="text-white" />
                  )}
                </div>
              )}
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/*"
                onChange={handleFileChange}
              />
            </div>
          </div>

          <div className="col-span-9 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-8">
              {/* Left Column: Profile Info */}
              <div className="space-y-4 flex-1">
                <div className="flex items-center gap-3">
                  <h1 className="text-3xl font-serif font-bold italic tracking-tight">
                    {profileUser.name}
                  </h1>
                  {profileUser.isEmailVerified && (
                    <CheckCircle2 size={20} className="text-emerald-500" />
                  )}
                </div>

                <p className="text-[12px] font-medium text-zinc-500 uppercase tracking-wide">
                  {profileUser.headline || "No headline provided."}
                </p>
                <p className="text-sm text-zinc-600">
                  {profileUser.department || "No department specified."}
                </p>

                <div className="flex items-center gap-6 text-[10px] font-bold text-zinc-600 uppercase tracking-tighter">
                  <span className="flex items-center gap-1">
                    <MapPin size={12} />{" "}
                    {profileUser.location || "Unknown Location"}
                  </span>
                  <span className="flex items-center gap-1">
                    {getLastActiveText(
                      profileUser.lastActiveAt || undefined
                    ) === "Online" ? (
                      <div className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                    ) : (
                      <Clock size={12} />
                    )}
                    {getLastActiveText(
                      profileUser.lastActiveAt || undefined
                    ) === "Online" ? (
                      <span className="text-emerald-600 font-bold">Online</span>
                    ) : (
                      `Last active: ${getLastActiveText(
                        profileUser.lastActiveAt || undefined
                      )}`
                    )}
                  </span>
                  {/* VIEWER ACTIVITY */}
                  <span className="flex items-center gap-1 text-zinc-500 bg-zinc-100 px-2 py-0.5">
                    <UserIcon size={12} /> {profileUser.connections || 0}{" "}
                    Connections
                  </span>
                </div>
              </div>

              {/* Right Column: Actions */}
              <div className="flex flex-col gap-2 min-w-40 shrink-0">
                {isOwnProfile ? (
                  <>
                    <EditProfileDialog
                      user={profileUser}
                      trigger={
                        <Button
                          variant="secondary"
                          className="w-full justify-start text-[10px] font-bold uppercase tracking-wider h-9"
                        >
                          <Pencil size={12} className="mr-2" /> Edit Profile
                        </Button>
                      }
                    />
                    <CreatePostDialog className="w-full justify-start text-[10px] font-bold uppercase tracking-wider h-9 bg-zinc-900 text-white hover:bg-zinc-800" />
                    <Button
                      variant="destructive"
                      onClick={handleLogout}
                      className="w-full justify-start text-[10px] font-bold uppercase tracking-wider h-9 bg-red-600 hover:bg-red-700"
                    >
                      <LogOut size={12} className="mr-2" /> Logout
                    </Button>
                  </>
                ) : (
                  <>
                    {profileUser.connectionStatus === "accepted" ? (
                      <>
                        <Button
                          variant="outline"
                          className="w-full justify-start text-[10px] font-bold uppercase tracking-wider h-9 border-zinc-200"
                          asChild
                        >
                          <Link to="/messages">
                            <MessageSquare
                              size={12}
                              className="mr-2 text-blue-600"
                            />{" "}
                            Message
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={() => connectMutation.mutate(profileUser.id)}
                          disabled={connectMutation.isPending}
                          className="w-full justify-start text-[10px] font-bold uppercase tracking-wider h-9 text-zinc-400 hover:text-red-600"
                        >
                          {connectMutation.isPending ? (
                            <div className="w-full flex justify-center">
                              <InlineLoader />
                            </div>
                          ) : (
                            <>
                              <UserMinus size={12} className="mr-2" />
                              Disconnect
                            </>
                          )}
                        </Button>
                      </>
                    ) : profileUser.connectionStatus === "pending_sent" ? (
                      <Button
                        variant="outline"
                        onClick={() => connectMutation.mutate(profileUser.id)}
                        disabled={connectMutation.isPending}
                        className="w-full justify-start text-[10px] font-bold uppercase tracking-wider h-9 text-zinc-500 border-zinc-200 hover:bg-zinc-50"
                      >
                        {connectMutation.isPending ? (
                          <div className="w-full flex justify-center">
                            <InlineLoader />
                          </div>
                        ) : (
                          <>
                            <Clock size={12} className="mr-2" />
                            Requested
                          </>
                        )}
                      </Button>
                    ) : profileUser.connectionStatus === "pending_received" ? (
                      <Button
                        onClick={() => connectMutation.mutate(profileUser.id)}
                        disabled={connectMutation.isPending}
                        className="w-full justify-start text-[10px] font-bold uppercase tracking-wider h-9 bg-blue-600 text-white hover:bg-blue-700"
                      >
                        {connectMutation.isPending ? (
                          <div className="w-full flex justify-center">
                            <InlineLoader className="white-loader" />
                          </div>
                        ) : (
                          <>
                            <UserPlus size={12} className="mr-2" />
                            Accept Request
                          </>
                        )}
                      </Button>
                    ) : (
                      <Button
                        onClick={() => connectMutation.mutate(profileUser.id)}
                        disabled={connectMutation.isPending}
                        className="w-full justify-start text-[10px] font-bold uppercase tracking-wider h-9 bg-zinc-900 text-white hover:bg-zinc-800"
                      >
                        {connectMutation.isPending ? (
                          <div className="w-full flex justify-center">
                            <InlineLoader className="white-loader" />
                          </div>
                        ) : (
                          <>
                            <UserPlus size={12} className="mr-2" />
                            Connect Peer
                          </>
                        )}
                      </Button>
                    )}
                  </>
                )}
              </div>
            </div>

            <p className="text-md text-zinc-500 font-serif italic leading-relaxed max-w-3xl mt-6">
              {profileUser.bio || "No bio provided."}
            </p>
          </div>
        </section>

        <div className="grid grid-cols-12 gap-12">
          {/* LEFT CONTENT: PUBLICATIONS & ACTIVITY LOG */}
          <div className="col-span-8">
            {/* Ensure the root Tabs component has no border/ring */}
            <Tabs
              defaultValue="posts"
              className="w-full border-none shadow-none ring-0"
            >
              <TabsList className="bg-transparent h-10 gap-8 border-b border-zinc-100 w-full justify-start rounded-none mb-8 px-0">
                <TabsTrigger
                  value="posts"
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-zinc-900 data-[state=active]:bg-transparent data-[state=active]:shadow-none px-0 pb-2 font-bold uppercase text-[10px] tracking-widest text-zinc-400 transition-all"
                >
                  My Publications
                  {profileData.stats?.totalPosts !== undefined && (
                    <span className="ml-2 text-zinc-500">({profileData.stats.totalPosts})</span>
                  )}
                </TabsTrigger>
                <TabsTrigger
                  value="activity"
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-zinc-900 data-[state=active]:bg-transparent data-[state=active]:shadow-none px-0 pb-2 font-bold uppercase text-[10px] tracking-wide text-zinc-400 transition-all"
                >
                  Activity Log
                </TabsTrigger>
              </TabsList>

              {/* Ensure TabsContent has no default border or ring */}
              <TabsContent
                value="posts"
                className="space-y-12 border-none p-0 outline-none ring-0"
              >
                {isPostsLoading ? (
                  <div className="flex justify-center py-12">
                    <Loader />
                  </div>
                ) : posts && posts.length > 0 ? (
                  <>
                    {posts.map((post) => (
                      <ManageablePost
                        key={post.id}
                        post={post}
                        isOwnProfile={isOwnProfile}
                      />
                    ))}
                    {/* Infinite Scroll Loader */}
                    <div ref={loadMoreRef} className="flex justify-center py-8">
                      {isFetchingNextPage && <Loader />}
                    </div>
                  </>
                ) : (
                  <div className="py-12 text-center text-zinc-400">
                    <p className="text-sm italic font-serif">
                      No publications yet.
                    </p>
                  </div>
                )}
              </TabsContent>

              <TabsContent
                value="activity"
                className="space-y-8 border-none p-0 outline-none ring-0"
              >
                {activities && activities.length > 0 ? (
                  activities.map((activity, idx) => (
                    <ActivityItem key={idx} activity={activity} />
                  ))
                ) : (
                  <div className="py-12 text-center text-zinc-400">
                    <p className="text-sm italic font-serif">
                      No recent activity.
                    </p>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>

          {/* RIGHT SIDEBAR: GOVERNANCE & ANALYTICS */}
          <div className="col-span-4 space-y-8">
            <section className="bg-zinc-900 text-white p-8 space-y-8">
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
                  <h3 className="text-sm font-bold uppercase tracking-wide text-zinc-500">
                    Analytics_Private
                  </h3>
                  <Lock size={12} className="text-zinc-600" />
                </div>
                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-[9px] font-bold text-zinc-500 uppercase mb-1">
                      Impact Score
                    </p>
                    <p className="text-4xl font-serif italic">
                      {profileData?.stats?.impactScore?.toLocaleString() || 0}
                    </p>
                  </div>
                  <div className="h-12 w-24 opacity-40">
                    <MiniChart />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-[12px] font-bold uppercase tracking-wide text-zinc-500">
                  Data_Governance
                </h3>
                {/* AUTO-CV GENERATION */}
                <Button
                  onClick={handleDownloadCV}
                  disabled={isDownloadingCV}
                  className="w-full bg-emerald-500 text-zinc-950 font-bold uppercase text-[10px] h-11 hover:bg-emerald-400"
                >
                  {isDownloadingCV ? (
                    <InlineLoader className="text-zinc-950" />
                  ) : (
                    <>
                      <Download size={14} className="mr-2" /> Auto-Generate CV
                    </>
                  )}
                </Button>
              </div>
            </section>
            <div className="p-6 bg-zinc-50 border border-zinc-100">
              <h4 className="text-[12px] font-bold uppercase tracking-wide text-zinc-600 mb-4">
                External Links
              </h4>
              <div className="space-y-3">
                {profileUser.links && profileUser.links.length > 0 ? (
                  profileUser.links.map((link) => (
                    <a
                      key={link.id}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between text-sm text-zinc-600 hover:text-zinc-900 group capitalize"
                    >
                      {link.type}{" "}
                      <ExternalLink
                        size={12}
                        className="opacity-0 group-hover:opacity-100 transition-opacity"
                      />
                    </a>
                  ))
                ) : (
                  <p className="text-xs text-zinc-400 italic">
                    No external links provided.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

// MATCHING FEED ITEM STYLE FROM HOME PAGE
function ManageablePost({
  post,
  isOwnProfile,
}: {
  post: Post;
  isOwnProfile: boolean;
}) {
  const queryClient = useQueryClient();
  const { data: user } = useUser();
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await api.delete(`/posts/${post.id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["profile", `@${user?.username}`],
      });
      setIsDeleteDialogOpen(false);
    },
  });

  const handleDelete = () => {
    deleteMutation.mutate();
  };

  const formattedDate = new Date(post.createdAt)
    .toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "2-digit",
    })
    .toUpperCase();

  return (
    <div className="group space-y-4 border-b border-zinc-100 pb-10 last:border-0">
      <ConfirmDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        onConfirm={handleDelete}
        isLoading={deleteMutation.isPending}
        title="Delete Publication"
        description="Are you sure you want to delete this publication? This action cannot be undone."
        confirmText="Delete"
      />
      <div className="flex items-center justify-between text-[10px] font-bold uppercase text-zinc-500">
        <div className="flex items-center gap-4">
          <span className="text-zinc-900">
            {post.type === "research" ? "RESEARCH" : "ACHIEVEMENT"}
          </span>
          <span>/</span>
          <span>{formattedDate}</span>
          <span className="flex items-center gap-1">
            {post.visibility === "public" ? (
              <Lock size={10} className="opacity-0" />
            ) : (
              <Lock size={10} />
            )}
            {post.visibility === "public" ? "PUBLIC" : "PRIVATE"}
          </span>
        </div>
        {/* EDIT/DELETE ACTIONS */}
        {isOwnProfile && (
          <div className="flex gap-3">
            <CreatePostDialog
              post={post}
              trigger={
                <button className="cursor-pointer text-zinc-900 hover:text-blue-600 transition-colors">
                  <Pencil size={16} />
                </button>
              }
            />
            <button
              onClick={() => setIsDeleteDialogOpen(true)}
              disabled={deleteMutation.isPending}
              className="cursor-pointer text-red-500 hover:text-red-700 transition-colors disabled:opacity-50"
            >
              <Trash2 size={16} />
            </button>
            <button className="cursor-pointer text-zinc-900">
              <MoreVertical size={16} />
            </button>
          </div>
        )}
      </div>

      <Link to="/post/$postId" params={{ postId: post.id.toString() }}>
        <h3 className="text-xl font-serif italic font-medium leading-tight group-hover:text-zinc-500 transition-colors cursor-pointer decoration-zinc-200 underline-offset-8">
          {post.title}
        </h3>
      </Link>
      {post.verificationStatus === "pending" && (
        <div className="flex items-center gap-2 text-sm text-yellow-600 mt-2">
          <Clock size={16} />
          <span>Pending review</span>
        </div>
      )}
      {post.verificationStatus === "rejected" && (
        <div className="space-y-2 mt-2">
          <div className="flex items-center gap-2 text-sm text-red-600">
            <ShieldX size={16} />
            <span className="font-bold">This publication has been rejected.</span>
          </div>
          {post.rejectionReason && (
            <div className="bg-red-50 border border-red-100 p-3 rounded-sm max-w-2xl">
              <p className="text-xs text-red-800">
                <span className="font-bold uppercase mr-2">Reason:</span>
                {post.rejectionReason}
              </p>
            </div>
          )}
        </div>
      )}

      {post.description && (
        <p className="text-sm text-zinc-600 leading-relaxed line-clamp-3">
          {post.description}
        </p>
      )}

      <div className="flex gap-6 pt-2">
        <div
          className={`flex items-center gap-1.5 text-[10px] font-bold ${
            post.isLiked ? "text-red-600" : "text-zinc-400"
          }`}
        >
          <Heart size={12} className={post.isLiked ? "fill-current" : ""} />{" "}
          {post.stats?.likes || 0}
        </div>
        <div
          className={`flex items-center gap-1.5 text-[10px] font-bold ${
            post.isSaved ? "text-blue-600" : "text-zinc-400"
          }`}
        >
          <Bookmark size={12} className={post.isSaved ? "fill-current" : ""} />{" "}
          {post.stats?.saves || 0}
        </div>
        <div className="flex items-center gap-1.5 text-[10px] font-bold text-zinc-400">
          <Eye size={12} /> {post.stats?.views || 0}
        </div>
      </div>
    </div>
  );
}

function ActivityItem({ activity }: { activity: Activity }) {
  const date = new Date(activity.createdAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="group flex gap-4 items-start border-b border-zinc-100 pb-6 last:border-0">
      <div className="mt-1">
        {activity.type === "liked" ? (
          <div className="size-8 rounded-full bg-red-50 flex items-center justify-center text-red-500">
            <Heart size={14} className="fill-current" />
          </div>
        ) : (
          <div className="size-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-500">
            <Bookmark size={14} className="fill-current" />
          </div>
        )}
      </div>
      <div className="space-y-1 flex-1">
        <div className="flex items-center gap-2 text-[10px] uppercase font-bold text-zinc-400">
          <span>
            {activity.type === "liked"
              ? "Liked Publication"
              : "Saved to Library"}
          </span>
          <span>•</span>
          <span>{date}</span>
        </div>
        <Link
          to="/post/$postId"
          params={{ postId: activity.post.id.toString() }}
        >
          <h4 className="font-serif text-lg leading-tight group-hover:text-zinc-600 transition-colors">
            {activity.post.title}
          </h4>
        </Link>
        <div className="flex items-center gap-2 mt-2">
          <UserAvatar
            name={activity.post.author?.name || ""}
            image={activity.post.author?.image}
            className="size-4"
            fallbackClassName="text-[8px]"
          />
          <span className="text-xs text-zinc-500">
            {activity.post.author?.name || ""}
          </span>
        </div>
      </div>
    </div>
  );
}

function MiniChart() {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={[{ v: 10 }, { v: 30 }, { v: 15 }, { v: 50 }, { v: 25 }]}>
        <Area
          type="monotone"
          dataKey="v"
          stroke="#10b981"
          fill="#10b981"
          fillOpacity={0.1}
          strokeWidth={2}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

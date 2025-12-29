import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Bookmark,
  Eye,
  FileSearch,
  GraduationCap,
  Heart,
  Plus,
  TrendingUp,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useEffect } from "react";
import { RollingNumber } from "@/components/ui/rolling-number";
import { motion } from "motion/react";
import { useDispatch, useSelector } from "react-redux";
import type { RootState } from "@/store";
import { initializePost, toggleLike, toggleSave, setInteraction } from "@/store/interactions-slice";
import { UserAvatar } from "@/components/user-avatar";
import { socket } from "@/lib/socket";
import { useQueryClient } from "@tanstack/react-query";

export const Route = createFileRoute("/_app/")({
  component: HomeComponent,
});

export default function HomeComponent() {
  const queryClient = useQueryClient();
  
  const { data: posts, isPending } = useQuery({
    queryKey: ["posts"],
    queryFn: async () => {
      // In a real app, you'd have a specific feed endpoint
      // For now, let's assume there's an explore or all posts endpoint
      const response = await api.get("/explore"); // Based on project structure
      return response.data;
    },
    refetchOnWindowFocus: false,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  const { data: trendingPost } = useQuery({
    queryKey: ["trending"],
    queryFn: async () => {
      const response = await api.get("/explore/trending");
      return response.data;
    },
  });

  const dispatch = useDispatch();

  useEffect(() => {
    // Listen for new posts
    const handlePostCreated = (newPost: any) => {
      console.log("New post received via socket:", newPost);
      queryClient.setQueryData(["posts"], (oldPosts: any[]) => {
        if (!oldPosts) return [newPost];
        // Prevent duplicates
        if (oldPosts.some(p => p.id === newPost.id)) return oldPosts;
        return [newPost, ...oldPosts];
      });
    };

    // Listen for interactions (likes/saves/views)
    const handlePostUpdated = (data: { postId: number; stats: any }) => {
      console.log("Post updated via socket:", data);
      dispatch(setInteraction({
        id: data.postId,
        stats: data.stats
      }));
    };

    socket.on("post:created", handlePostCreated);
    socket.on("post:updated", handlePostUpdated);

    return () => {
      socket.off("post:created", handlePostCreated);
      socket.off("post:updated", handlePostUpdated);
    };
  }, [queryClient, dispatch]);

  return (
    <main className="min-h-screen bg-[#F9F9F8] dark:bg-zinc-950 text-zinc-900">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* LEFT: COMMAND TERMINAL */}
          <div className="md:col-span-3 space-y-6 sticky top-24">
            <section className="pt-4">
              <h3 className="text-[10px] font-bold uppercase text-zinc-500 mb-4">
                Quick Actions
              </h3>
              <nav className="space-y-1">
                <ShortcutButton
                  icon={<Plus size={16} />}
                  label="New Publication"
                />
                <ShortcutButton
                  icon={<FileSearch size={16} />}
                  label="Peer Review"
                />
                <Link to="/library">
                  <ShortcutButton icon={<Bookmark size={16} />} label="Library" />
                </Link>
              </nav>
            </section>

            <section className="border-t border-zinc-200 pt-4">
              <h3 className="text-[10px] font-bold uppercase text-zinc-500 mb-4">
                Impact Metrics
              </h3>
              <div className="space-y-4 px-2">
                <Metric label="h-index" value="24" />
                <Metric label="Citations" value="1,402" />
                <div className="bg-zinc-100 p-3 mt-4">
                  <p className="text-[11px] leading-snug italic text-zinc-600">
                    "Your paper on Protein Folding was cited by Nature in the
                    last 24h."
                  </p>
                </div>
              </div>
            </section>
          </div>

          {/* CENTER: THE ARCHIVE FEED */}
          <div className="md:col-span-6 space-y-12">
            {/* TRENDING SECTION */}
            <section>
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <TrendingUp size={16} className="text-zinc-400" />
                  <h2 className="font-serif text-2xl italic">
                    Trending Publications
                  </h2>
                </div>
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                  Dec 2025
                </span>
              </div>

              {trendingPost ? (
                <Link
                  to="/post/$postId"
                  params={{ postId: trendingPost.id.toString() }}
                >
                  <div className="group cursor-pointer border-l-2 border-zinc-900 pl-6 py-2 hover:bg-zinc-100/50 transition-colors">
                    <span className="text-[10px] font-bold text-blue-600 uppercase tracking-tighter mb-2 block">
                      {trendingPost.type}
                    </span>
                    <h3 className="font-serif text-2xl leading-tight mb-2 group-hover:underline decoration-1 underline-offset-4">
                      {trendingPost.title}
                    </h3>
                    <div className="flex items-center gap-4 text-xs text-zinc-500">
                      <span className="font-medium text-zinc-900 underline underline-offset-2">
                        {trendingPost.author?.name}
                      </span>
                      <span>•</span>
                      <span>{trendingPost.interactions} Interactions</span>
                    </div>
                  </div>
                </Link>
              ) : (
                <div className="text-sm text-zinc-400 italic">
                  Analyzing global trends...
                </div>
              )}
            </section>

            <div className="h-px bg-zinc-200 w-full" />

            {/* MAIN FEED - Animated Scroll List */}
            <section className="space-y-12">
              {isPending ? (
                <div className="flex flex-col items-center py-20 space-y-4">
                  <Loader2 className="animate-spin text-zinc-300" />
                  <p className="text-[10px] uppercase font-bold text-zinc-400 tracking-widest">
                    Accessing Repository...
                  </p>
                </div>
              ) : posts && posts.length > 0 ? (
                posts.map((post: any) => (
                  <FeedItem
                    key={post.id}
                    id={post.id}
                    author={post.author}
                    dept={post.type}
                    time={new Date(post.createdAt).toLocaleDateString()}
                    title={post.title}
                    abstract={post.description}
                    initialLikes={post.stats?.likes || 0}
                    initialSaves={post.stats?.saves || 0}
                    initialViews={post.stats?.views || 0}
                    isLiked={post.isLiked}
                    isSaved={post.isSaved}
                  />
                ))
              ) : (
                <div className="text-center py-20">
                  <p className="text-zinc-500 italic font-serif">
                    The archive is currently empty.
                  </p>
                </div>
              )}
            </section>
          </div>

          {/* RIGHT: IDENTITY & CONNECT */}
          <div className="md:col-span-3 space-y-8 sticky top-24">
            <section className="bg-white border border-zinc-200 p-6 shadow-sm rounded-md">
              <div className="flex items-center gap-3 mb-4">
                <GraduationCap size={20} className="text-zinc-400" />
                <h3 className="text-[10px] font-bold uppercase  text-zinc-500">
                  Identity
                </h3>
              </div>
              <div className="space-y-4">
                <div>
                  <p className="font-serif text-xl">Dr. Alexander Morgan</p>
                  <p className="text-xs text-zinc-500 italic">
                    PI / Oncology Division
                  </p>
                </div>
                <p className="text-xs text-zinc-600 leading-relaxed border-l border-zinc-200 pl-3">
                  Investigating AI-driven diagnostics for early stage cellular
                  mutations.
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}

function ShortcutButton({
  icon,
  label,
}: {
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <Button
      className="w-full flex items-center justify-between px-2 py-2.5 text-xs font-bold uppercase tracking-wide "
      variant={"ghost"}
    >
      <span className="flex items-center gap-3">
        {icon}
        {label}
      </span>
      <span className="opacity-0 group-hover:opacity-100 transition-opacity">
        →
      </span>
    </Button>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-baseline border-b border-zinc-100 pb-2">
      <span className="text-[10px] uppercase tracking-tighter text-zinc-400 font-bold">
        {label}
      </span>
      <span className="font-serif text-2xl italic">{value}</span>
    </div>
  );
}

function FeedItem({
  id,
  author,
  dept,
  time,
  title,
  abstract,
  initialLikes,
  initialSaves,
  initialViews,
  isLiked,
  isSaved,
}: any) {
  const dispatch = useDispatch();
  
  const interaction = useSelector((state: RootState) => state.interactions[id]);

  useEffect(() => {
    dispatch(initializePost({
      id,
      isLiked,
      isSaved,
      likes: Number(initialLikes),
      saves: Number(initialSaves),
      views: Number(initialViews)
    }));
  }, [dispatch, id, isLiked, isSaved, initialLikes, initialSaves, initialViews]);

  const currentLikes = interaction?.likesCount ?? Number(initialLikes);
  const currentSaves = interaction?.savesCount ?? Number(initialSaves);
  const currentIsLiked = interaction?.isLiked ?? isLiked;
  const currentIsSaved = interaction?.isSaved ?? isSaved;
  const currentViews = interaction?.viewsCount ?? Number(initialViews);

  const likeMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post(`/actions/like/${id}`);
      return response.data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post(`/actions/save/${id}`);
      return response.data;
    },
  });

  const toggleAction = (action: "like" | "save") => {
    if (action === "like") {
      dispatch(toggleLike(id));
      likeMutation.mutate();
    } else {
      dispatch(toggleSave(id));
      saveMutation.mutate();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.6, ease: [0.215, 0.61, 0.355, 1] }}
      className="space-y-4 group border-b pb-12 last:border-0"
    >
      <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-zinc-400">
        <div className="flex gap-2 items-center">
          <Popover>
            <PopoverTrigger asChild>
              <button className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                <UserAvatar
                    name={author?.name}
                    image={author?.image}
                    className="h-6 w-6 border border-zinc-200"
                    fallbackClassName="text-[8px]"
                />
                <span className="text-zinc-900 hover:underline">
                  {author?.name || "Anonymous"}
                </span>
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-80" align="start">
              <div className="flex gap-4">
                <UserAvatar
                    name={author?.name}
                    image={author?.image}
                    className="h-12 w-12 border border-zinc-200"
                    fallbackClassName="text-sm"
                />
                <div className="space-y-1">
                  <h4 className="text-sm font-semibold">{author?.name}</h4>
                  <p className="text-xs text-muted-foreground">
                    @{author?.username}
                  </p>
                  <div className="flex items-center pt-2">
                    <span className="text-xs text-muted-foreground">
                      <span className="font-bold text-foreground">{author?.connections || 0}</span>{" "}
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
                        params={{ username: author?.username || "unknown" }}
                      >
                        View Profile
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            </PopoverContent>
          </Popover>
          <span>/</span>
          <span>{dept}</span>
        </div>
        <span>{time}</span>
      </div>
      <Link to="/post/$postId" params={{ postId: id.toString() }}>
        <h3 className="font-serif text-2xl group-hover:text-blue-900 transition-colors cursor-pointer leading-tight">
          {title}
        </h3>
      </Link>
      <p className="text-sm text-zinc-600 leading-relaxed line-clamp-3 font-serif italic">
        "{abstract}"
      </p>
      <div className="flex justify-between pt-2">
        <div className="flex gap-2">
          <Link
            to="/post/$postId"
            params={{ postId: id.toString() }}
            className="text-[10px] font-bold uppercase tracking-widest hover:text-zinc-900 text-zinc-400 border-b border-transparent hover:border-zinc-900 pb-1 transition-all"
          >
            Read Record
          </Link>
          <button className="text-[10px] font-bold uppercase tracking-widest hover:text-zinc-900 text-zinc-400 border-b border-transparent hover:border-zinc-900 pb-1 transition-all">
            Cite
          </button>
        </div>
        <div className="flex items-center gap-4 select-none">
          <button
            onClick={() => toggleAction("like")}
            disabled={likeMutation.isPending}
            className={`group flex items-center gap-1.5 transition-all duration-300 disabled:opacity-50 px-2 py-0.5 rounded-sm border ${
              currentIsLiked
                ? "text-red-600 bg-red-50 border-red-100"
                : "text-zinc-400 border-transparent hover:bg-zinc-100"
            }`}
          >
            <Heart
              className={`size-4 transition-all duration-300 ${
                currentIsLiked
                  ? "fill-current scale-110"
                  : "group-hover:text-red-400"
              }`}
            />
            <RollingNumber value={currentLikes} direction={currentIsLiked ? "up" : "down"} />
          </button>

          <button
            onClick={() => toggleAction("save")}
            disabled={saveMutation.isPending}
            className={`group flex items-center gap-1.5 transition-all duration-300 disabled:opacity-50 px-2 py-0.5 rounded-sm border ${
              currentIsSaved
                ? "text-blue-600 bg-blue-50 border-blue-100"
                : "text-zinc-400 border-transparent hover:bg-zinc-100"
            }`}
          >
            <Bookmark
              className={`size-4 transition-all duration-300 ${
                currentIsSaved
                  ? "fill-current scale-110"
                  : "group-hover:text-blue-400"
              }`}
            />
            <RollingNumber value={currentSaves} direction={currentIsSaved ? "up" : "down"} />
          </button>

          <div className="flex items-center gap-1.5">
            <Eye className="size-4 text-zinc-400" />
            <RollingNumber value={currentViews} direction="up" />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function Loader2({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}
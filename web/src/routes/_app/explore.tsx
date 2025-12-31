import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { api } from "@/lib/api";
import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Filter,
  Globe,
  Library,
  Sparkles,
  Loader2,
  ArrowRight,
  Heart,
  Bookmark,
  Eye,
  Clock,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { CalendarIcon, Plus } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { RollingNumber } from "@/components/ui/rolling-number";
import { motion } from "motion/react";
import { useDispatch, useSelector } from "react-redux";
import type { RootState } from "@/store";
import {
  initializePost,
  toggleLike,
  toggleSave,
} from "@/store/interactions-slice";
import { UserAvatar } from "@/components/user-avatar";
import { useUser } from "@/hooks/use-user";
import type { Post, User } from "@/hooks/use-user";

export const Route = createFileRoute("/_app/explore")({
  component: ExploreComponent,
});

function ExploreComponent() {
  const { data: user } = useUser();
  const { data: posts, isLoading: isPostsLoading } = useQuery<Post[]>({
    queryKey: ["posts", "explore"],
    queryFn: async () => {
      const response = await api.get("/explore");
      return response.data;
    },
    refetchOnWindowFocus: false,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  const { data: events, isLoading: isEventsLoading } = useQuery<any[]>({
    queryKey: ["events", "list"],
    queryFn: async () => {
      const response = await api.get("/events");
      return response.data;
    },
  });

  const featuredEvent = events?.[0];

  return (
    <div className="min-h-screen bg-[#F9F9F8] dark:bg-zinc-950 text-zinc-900">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
          {/* LEFT: DISCOVERY FILTERS */}
          <aside className="md:col-span-3 space-y-8 sticky top-24">
            <div>
              <h3 className="text-[10px] font-bold uppercase tracking-wide text-zinc-500 mb-4 flex items-center gap-2">
                <Filter size={14} /> Refine Research
              </h3>
              <nav className="space-y-4">
                <div className="space-y-1.5">
                  <span className="text-[10px] uppercase font-bold text-zinc-400">
                    Field
                  </span>
                  <Select>
                    <SelectTrigger className="rounded-none border-b-2 border-zinc-200 bg-transparent h-8 text-xs font-bold uppercase tracking-wider focus:ring-0">
                      <SelectValue placeholder="All Divisions" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CS">Computer Science</SelectItem>
                      <SelectItem value="IT">Information Technology</SelectItem>
                      <SelectItem value="AIDS">AI & Data Science</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <CategoryLink label="Open Access" count="1.2k" active />
                  <CategoryLink label="Peer Reviewed" count="842" />
                  <CategoryLink label="Preprints" count="156" />
                  <CategoryLink label="Datasets" count="45" />
                </div>
              </nav>
            </div>

            <div className="space-y-2">
                <Link to="/library">
                <Button
                    variant="outline"
                    className="w-full justify-start text-[10px] font-bold uppercase tracking-widest border-zinc-200 h-10"
                >
                    <Library size={14} className="mr-2" /> My Library
                </Button>
                </Link>
                
                {user?.role === "admin" && <CreateEventDialog />}
            </div>
          </aside>

          {/* CENTER: DISCOVERY STREAM */}
          <div className="md:col-span-6 space-y-12">
            {/* FEATURED DISCOVERY */}
            <section className="bg-zinc-900 text-zinc-100 p-8 relative overflow-hidden rounded-sm min-h-[300px] flex flex-col justify-center">
              <Sparkles className="absolute -right-4 -top-4 size-24 text-zinc-800 opacity-50" />
              <div className="relative z-10">
                {featuredEvent ? (
                    <>
                        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-400">
                        Trending Event
                        </span>
                        <h2 className="font-serif text-3xl italic mt-2 mb-4">
                        {featuredEvent.title}
                        </h2>
                        <p className="text-sm text-zinc-400 leading-relaxed mb-6 font-serif">
                        {featuredEvent.description}
                        </p>
                        <div className="flex items-center gap-4 mb-6">
                            <div className="flex items-center gap-2 text-[10px] uppercase font-bold text-zinc-500">
                                <Globe size={12} /> {featuredEvent.location}
                            </div>
                            <div className="flex items-center gap-2 text-[10px] uppercase font-bold text-zinc-500">
                                <Clock size={12} /> {new Date(featuredEvent.eventDate).toLocaleDateString()}
                            </div>
                        </div>
                        <Button className="rounded-none bg-white text-zinc-900 hover:bg-zinc-200 uppercase text-[10px] font-bold tracking-widest px-6 h-10">
                        View Details
                        </Button>
                    </>
                ) : (
                    <div className="text-center py-10">
                        <h2 className="font-serif text-2xl italic mb-4 text-zinc-300">
                            No active events found.
                        </h2>
                        <p className="text-sm text-zinc-500 font-serif max-w-sm mx-auto">
                            There are no trending events at the moment. Check back later for upcoming academic gatherings.
                        </p>
                    </div>
                )}
              </div>
            </section>

            {/* EXPLORE FEED */}
                        <section className="space-y-12 pt-4">
                          <h3 className="font-serif text-xl italic border-b border-zinc-200 pb-2">
                            Recently Indexed
                          </h3>
            
                          {isPostsLoading ? (
                            <div className="flex flex-col items-center py-20 space-y-4">
                              <Loader2 className="animate-spin text-zinc-300" />
                              <p className="text-[10px] uppercase font-bold text-zinc-400 tracking-widest">
                                Querying Global Archive...
                              </p>
                            </div>
                          ) : posts && posts.length > 0 ? (
                                            posts
                                              .filter(
                                                (post) => post.verificationStatus !== "rejected"
                                              )
                                              .map((post) => (
                                                <ExploreItem
                                                  key={post.id}
                                                  id={post.id}
                                                  type={post.type}
                                                  title={post.title}
                                                  description={post.description}
                                                  author={post.author!}
                                                  tags={[post.type]}
                                                  impact={post.verificationStatus}
                                                  stats={post.stats || { likes: 0, views: 0, saves: 0 }}
                                                  isLiked={post.isLiked || false}
                                                  isSaved={post.isSaved || false}
                                                />
                                              ))
                            
                          ) : (
                            <div className="text-center py-20">
                              <p className="text-zinc-500 italic font-serif">
                                No public records found in the current sector.
                              </p>
                            </div>
                          )}
                        </section>
                      </div>
            
                      {/* RIGHT: GLOBAL TRENDS */}
                      <aside className="md:col-span-3 space-y-8 sticky top-24">
                        <section className="pt-4">
                          <h3 className="text-[10px] font-bold uppercase tracking-wide text-zinc-500 mb-4 flex items-center gap-2">
                            <Globe size={14} /> Global Impact
                          </h3>
                          <div className="space-y-6">
                            <TrendingTopic topic="Bio-informatics" change="+12.4%" />
                            <TrendingTopic topic="Large Language Models" change="+8.2%" />
                            <TrendingTopic topic="Quantum Cryptography" change="+4.1%" />
                          </div>
                        </section>
            
                        <section className="bg-zinc-100 p-6 space-y-4 rounded-md">
                          <div className="flex items-center gap-2 text-zinc-900">
                            <Library size={16} />
                            <h3 className="text-[10px] font-bold uppercase tracking-widest">
                              Scholar Spotlight
                            </h3>
                          </div>
                          <p className="text-xs text-zinc-600 italic font-serif leading-relaxed">
                            "Our 'Open Data' initiative has reached 10,000 indexed datasets.
                            Thank you for your contributions to the archive."
                          </p>
                        </section>
                      </aside>
                    </div>
                  </div>
                </div>
              );
            }
            
            // HELPERS
            interface CategoryLinkProps {
              label: string;
              count: string;
              active?: boolean;
            }
            
            function CategoryLink({ label, count, active = false }: CategoryLinkProps) {
              return (
                <button
                  className={`w-full flex justify-between items-center px-2 py-2 text-[11px] font-bold uppercase tracking-wide transition-all border-l-2 ${
                    active
                      ? "border-zinc-900 text-zinc-900 bg-zinc-100"
                      : "border-transparent text-zinc-400 hover:text-zinc-600"
                  }`}
                >
                  {label}
                  <span className="text-[9px] opacity-60 italic">{count}</span>
                </button>
              );
            }
            
            interface TrendingTopicProps {
              topic: string;
              change: string;
            }
            
            function TrendingTopic({ topic, change }: TrendingTopicProps) {
              return (
                <div className="group cursor-pointer">
                  <div className="flex justify-between items-end mb-1">
                    <span className="text-sm font-serif group-hover:underline underline-offset-4">
                      {topic}
                    </span>
                    <span className="text-[10px] font-bold text-green-600">{change}</span>
                  </div>
                  <div className="h-[1px] w-full bg-zinc-200 group-hover:bg-zinc-400 transition-colors" />
                </div>
              );
            }
            
            interface ExploreItemProps {
              id: number;
              type: string;
              title: string;
              description: string | null;
              author: User;
              tags: string[];
              impact: string;
              stats: {
                likes: number;
                views: number;
                saves: number;
              };
              isLiked: boolean;
              isSaved: boolean;
            }
                        function ExploreItem({
              id,
              type,
              title,
              description,
              author,
              tags,
              impact,
              stats,
              isLiked,
              isSaved,
            }: ExploreItemProps) {  const dispatch = useDispatch();
  
  const interaction = useSelector((state: RootState) => state.interactions[id]);

  useEffect(() => {
    dispatch(initializePost({
      id,
      isLiked,
      isSaved,
      likes: Number(stats?.likes || 0),
      saves: Number(stats?.saves || 0),
      views: Number(stats?.views || 0)
    }));
  }, [dispatch, id, isLiked, isSaved, stats]);

  const currentLikes = interaction?.likesCount ?? Number(stats?.likes || 0);
  const currentSaves = interaction?.savesCount ?? Number(stats?.saves || 0);
  const currentIsLiked = interaction?.isLiked ?? isLiked;
  const currentIsSaved = interaction?.isSaved ?? isSaved;
  const currentViews = interaction?.viewsCount ?? Number(stats?.views || 0);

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
      className="group border-b border-zinc-100 pb-10"
    >
      <div className="flex items-center gap-2 mb-3">
        <span className="text-[9px] font-bold uppercase tracking-widest bg-zinc-900 text-white px-2 py-0.5">
          {type}
        </span>
        {impact === "pending" ? (
          <span className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-yellow-600">
            <Clock size={12} />
            Pending
          </span>
        ) : (
          <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-400">
            {impact}
          </span>
        )}
      </div>
      <Link to="/post/$postId" params={{ postId: id.toString() }}>
        <h4 className="font-serif text-2xl leading-tight mb-2 group-hover:text-zinc-600 transition-colors cursor-pointer">
          {title}
        </h4>
      </Link>
      
      {description && (
        <p className="text-sm text-zinc-600 leading-relaxed mb-4 font-serif italic line-clamp-2">
          "{description}"
        </p>
      )}

      <div className="mb-4">
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              className="h-auto p-0 hover:bg-transparent text-left group/author"
            >
              <div className="flex items-center gap-3">
                <UserAvatar
                    name={author?.name}
                    image={author?.image}
                    className="h-8 w-8 border border-zinc-200"
                    fallbackClassName="text-xs"
                />
                <div className="flex flex-col">
                  <span className="text-xs text-zinc-900 font-bold group-hover/author:underline decoration-zinc-400 underline-offset-2">
                    {author?.name || "Institutional Anonymous"}
                  </span>
                  <span className="text-[10px] text-zinc-500 font-serif italic">
                    @{author?.username || "anonymous"}
                  </span>
                </div>
              </div>
            </Button>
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
      </div>

      <div className="flex gap-2 mb-4">
        {tags.map((tag: string) => (
          <span
            key={tag}
            className="text-[10px] text-zinc-400 border border-zinc-200 px-2 py-0.5 uppercase tracking-tighter"
          >
            #{tag}
          </span>
        ))}
      </div>

      <div className="flex items-center justify-between mt-4">
        <div className="flex items-center gap-4 text-zinc-400">
          <div className="flex items-center gap-1 text-[10px] font-bold">
            <Eye size={12} /> {currentViews}
          </div>
          <button
            onClick={() => toggleAction("like")}
            disabled={likeMutation.isPending}
            className={`flex items-center gap-1.5 text-[10px] font-bold hover:text-red-500 transition-all duration-300 disabled:opacity-50 px-2 py-0.5 rounded-sm border ${
              currentIsLiked
                ? "text-red-600 bg-red-50 border-red-100"
                : "border-transparent"
            }`}
          >
            <Heart
              size={12}
              className={`transition-all duration-300 ${
                currentIsLiked ? "fill-current scale-110" : ""
              }`}
            />{" "}
            <RollingNumber value={currentLikes} direction={currentIsLiked ? "up" : "down"} />
          </button>
          <button
            onClick={() => toggleAction("save")}
            disabled={saveMutation.isPending}
            className={`flex items-center gap-1.5 text-[10px] font-bold hover:text-blue-500 transition-all duration-300 disabled:opacity-50 px-2 py-0.5 rounded-sm border ${
              currentIsSaved
                ? "text-blue-600 bg-blue-50 border-blue-100"
                : "border-transparent"
            }`}
          >
            <Bookmark
              size={12}
              className={`transition-all duration-300 ${
                currentIsSaved ? "fill-current scale-110" : ""
              }`}
            />{" "}
            <RollingNumber value={currentSaves} direction={currentIsSaved ? "up" : "down"} />
          </button>
        </div>

        <Link
          to="/post/$postId"
          params={{ postId: id.toString() }}
          className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 hover:text-zinc-900 flex items-center gap-1"
        >
          Access Record <ArrowRight size={12} />
        </Link>
      </div>
    </motion.div>
  );
}

function CreateEventDialog() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [date, setDate] = useState<Date>();
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await api.post("/events", data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["events", "list"] });
      setOpen(false);
      setTitle("");
      setDescription("");
      setLocation("");
      setDate(undefined);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) return;
    createMutation.mutate({
      title,
      description,
      location,
      eventDate: date.toISOString(),
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="w-full justify-start text-[10px] font-bold uppercase tracking-widest border-zinc-900 h-10 bg-zinc-900 text-white hover:bg-zinc-800 hover:text-white"
        >
          <Plus size={14} className="mr-2" /> Create New Event
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px] rounded-none border-2 border-zinc-900 p-0 overflow-hidden">
        <div className="bg-zinc-900 text-white p-6">
            <h2 className="font-serif text-2xl italic">Create Trending Event</h2>
            <p className="text-[10px] uppercase font-bold tracking-[0.2em] text-zinc-400 mt-1">
                Establish a new platform-wide featured event
            </p>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-6 bg-[#F9F9F8]">
          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest">Event Title</label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Title of the event..."
                className="rounded-none border-zinc-200 focus-visible:ring-zinc-900 font-serif italic"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest">Description</label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="A brief overview of the event..."
                className="rounded-none border-zinc-200 focus-visible:ring-zinc-900 min-h-[100px] font-serif"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest">Location</label>
                    <Input
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="Campus / Virtual"
                        className="rounded-none border-zinc-200 focus-visible:ring-zinc-900 text-xs"
                        required
                    />
                </div>
                <div className="space-y-1 flex flex-col">
                    <label className="text-[10px] uppercase font-bold text-zinc-500 tracking-widest">Event Date</label>
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                                variant="outline"
                                className={`rounded-none border-zinc-200 justify-start text-left font-normal h-10 ${!date && "text-muted-foreground"}`}
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {date ? format(date, "PPP") : <span>Pick a date</span>}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0 rounded-none border-2 border-zinc-900" align="start">
                            <Calendar
                                mode="single"
                                selected={date}
                                onSelect={setDate}
                                initialFocus
                            />
                        </PopoverContent>
                    </Popover>
                </div>
            </div>
          </div>
          <DialogFooter>
            <Button 
                type="submit" 
                className="w-full rounded-none bg-zinc-900 text-white hover:bg-zinc-800 uppercase text-[10px] font-bold tracking-[0.2em] h-12"
                disabled={createMutation.isPending}
            >
              {createMutation.isPending ? "Publishing..." : "Publish Event"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
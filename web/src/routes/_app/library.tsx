import { api } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Bookmark,
  Heart,
  Loader2,
  BookOpen,
  ArrowLeft,
  Clock,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { motion } from "motion/react";
import type { Post } from "@/hooks/use-user";

export const Route = createFileRoute("/_app/library")({
  component: LibraryPage,
});

function LibraryPage() {
  const { data: likedPosts, isLoading: loadingLikes } = useQuery<Post[]>({
    queryKey: ["posts", "liked"],
    queryFn: async () => {
      const response = await api.get("/actions/liked");
      return response.data;
    },
  });

  const { data: savedPosts, isLoading: loadingSaves } = useQuery<Post[]>({
    queryKey: ["posts", "saved"],
    queryFn: async () => {
      const response = await api.get("/actions/saved");
      return response.data;
    },
  });

  return (
    <main className="min-h-screen bg-[#F9F9F8] dark:bg-zinc-950 text-zinc-900">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center gap-4 mb-12">
           <Link to="/" className="p-2 hover:bg-zinc-100 rounded-full transition-colors">
              <ArrowLeft size={20} />
           </Link>
           <div>
              <h1 className="text-3xl font-serif italic">Researcher Library</h1>
              <p className="text-xs font-bold uppercase tracking-widest text-zinc-400">Personal Archive & Bookmarks</p>
           </div>
        </div>

        <Tabs defaultValue="saved" className="space-y-8">
          <TabsList className="bg-transparent h-auto p-0 gap-8 border-b border-zinc-200 w-full justify-start rounded-none">
            <TabsTrigger 
              value="saved" 
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-zinc-900 data-[state=active]:bg-transparent data-[state=active]:shadow-none px-0 pb-4 font-bold uppercase text-[10px] tracking-widest text-zinc-400 transition-all"
            >
              <Bookmark size={14} className="mr-2" /> Saved Records
            </TabsTrigger>
            <TabsTrigger 
              value="liked" 
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-zinc-900 data-[state=active]:bg-transparent data-[state=active]:shadow-none px-0 pb-4 font-bold uppercase text-[10px] tracking-widest text-zinc-400 transition-all"
            >
              <Heart size={14} className="mr-2" /> Liked Publications
            </TabsTrigger>
          </TabsList>

          <TabsContent value="saved" className="space-y-6 outline-none">
            {loadingSaves ? (
              <LoadingState />
            ) : savedPosts && savedPosts.length > 0 ? (
              savedPosts.map((post) => <LibraryItem key={post.id} post={post} />)
            ) : (
              <EmptyState message="No saved records found in your archive." />
            )}
          </TabsContent>

          <TabsContent value="liked" className="space-y-6 outline-none">
            {loadingLikes ? (
              <LoadingState />
            ) : likedPosts && likedPosts.length > 0 ? (
              likedPosts.map((post) => <LibraryItem key={post.id} post={post} />)
            ) : (
              <EmptyState message="You haven't liked any publications yet." />
            )}
          </TabsContent>
        </Tabs>
      </div>
    </main>
  );
}

function LibraryItem({ post }: { post: Post }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="group p-6 bg-white border border-zinc-200 hover:border-zinc-900 transition-all rounded-sm"
    >
      <div className="flex justify-between items-start mb-4">
        <span className="text-[10px] font-bold text-blue-600 uppercase tracking-tighter">
          {post.type}
        </span>
        <div className="flex items-center gap-1 text-[10px] text-zinc-400 font-bold uppercase">
           <Clock size={12} />
           {new Date(post.createdAt).toLocaleDateString()}
        </div>
      </div>
      
      <Link to="/post/$postId" params={{ postId: post.id.toString() }}>
        <h3 className="font-serif text-xl mb-3 group-hover:underline decoration-1 underline-offset-4">
          {post.title}
        </h3>
      </Link>
      
      <div className="flex items-center justify-between mt-6 pt-4 border-t border-zinc-50">
        <div className="flex items-center gap-2">
           <div className="size-6 bg-zinc-100 rounded-full flex items-center justify-center text-[10px] font-bold">
              {post.author?.name?.substring(0, 1)}
           </div>
           <span className="text-xs text-zinc-600 font-medium">{post.author?.name}</span>
        </div>
        
        <Link 
          to="/post/$postId" 
          params={{ postId: post.id.toString() }}
          className="text-[10px] font-bold uppercase tracking-widest flex items-center gap-2 hover:text-blue-600 transition-colors"
        >
          Access Record <BookOpen size={12} />
        </Link>
      </div>
    </motion.div>
  );
}

function LoadingState() {
  return (
    <div className="flex flex-col items-center py-20 space-y-4">
      <Loader2 className="animate-spin text-zinc-300" />
      <p className="text-[10px] uppercase font-bold text-zinc-400 tracking-widest">Synchronizing Library...</p>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="text-center py-20 border-2 border-dashed border-zinc-100 rounded-lg">
      <p className="text-zinc-500 italic font-serif">{message}</p>
      <Link to="/" className="text-[10px] font-bold uppercase tracking-widest mt-4 inline-block underline underline-offset-4">
        Explore Archives
      </Link>
    </div>
  );
}

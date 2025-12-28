import { api } from "@/lib/api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Heart,
  Loader2,
  MessageSquare,
  Sparkles,
  User as UserIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useEffect, useRef } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export const Route = createFileRoute("/_app/post/$postId")({
  component: PostDetailComponent,
});

function PostDetailComponent() {
  const { postId } = Route.useParams();
  const queryClient = useQueryClient();
  const viewRecorded = useRef(false);

  // Record view on mount
  useEffect(() => {
    if (viewRecorded.current) return;
    viewRecorded.current = true;

    api.post(`/posts/${postId}/view`).catch((err) => {
       console.error("Failed to record view", err);
    });
  }, [postId]);

  const {
    data: post,
    isPending,
    isError,
  } = useQuery({
    queryKey: ["post", postId],
    queryFn: async () => {
      const response = await api.get(`/posts/${postId}`);
      return response.data;
    },
  });

  const { mutate: toggleLike } = useMutation({
    mutationFn: async () => {
      return await api.post(`/actions/like/${postId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["post", postId] });
    },
  });

  const { mutate: toggleSave } = useMutation({
    mutationFn: async () => {
      return await api.post(`/actions/save/${postId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["post", postId] });
    },
  });

  if (isPending) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center space-y-4">
        <Loader2 className="size-8 animate-spin text-zinc-400" />
        <p className="text-sm text-muted-foreground font-serif italic">
          Retrieving academic record...
        </p>
      </div>
    );
  }

  if (isError || !post) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center space-y-4">
        <h2 className="text-2xl font-serif">Record Not Found</h2>
        <p className="text-muted-foreground">
          The requested publication could not be located in the archives.
        </p>
        <Button asChild variant="outline">
          <Link to="/">Return to Feed</Link>
        </Button>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#F9F9F8] dark:bg-zinc-950 pb-20">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Button
          variant="ghost"
          asChild
          className="mb-8 p-0 h-auto hover:bg-transparent text-zinc-500 hover:text-zinc-900 transition-colors"
        >
          <Link to="/">
            <ArrowLeft className="mr-2 size-4" />
            <span className="text-xs font-bold uppercase tracking-widest">
              Back to Archive
            </span>
          </Link>
        </Button>

        <article className="space-y-8">
          {/* Header */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Badge
                variant="outline"
                className="rounded-none border-zinc-300 text-[10px] uppercase tracking-tighter font-bold"
              >
                {post.type}
              </Badge>
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-1">
                <Calendar size={12} />
                {new Date(post.createdAt).toLocaleDateString(undefined, {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </span>
            </div>
            <h1 className="text-4xl md:text-5xl font-serif leading-tight text-zinc-900">
              {post.title}
            </h1>

            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center gap-4">
                <Avatar className="h-10 w-10 border border-zinc-200">
                  <AvatarImage
                    src={post.author?.image}
                    alt={post.author?.name}
                    className="object-cover"
                  />
                  <AvatarFallback>
                    <UserIcon className="h-5 w-5 text-zinc-400" />
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-bold text-zinc-900 leading-none">
                    {post.author?.name}
                  </p>
                  <p className="text-xs text-zinc-500 italic">
                    @{post.author?.username}
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2">
                <div className="flex items-center text-zinc-500 text-xs font-bold mr-4 gap-1" title="Views">
                    <Eye size={16} />
                    {post.stats?.views || 0}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className={`gap-2 transition-all duration-300 ${
                    post.isLiked ? "text-red-600 border-red-200 bg-red-50" : ""
                  }`}
                  onClick={() => toggleLike()}
                >
                  <Heart
                    size={16}
                    className={`transition-all duration-300 ${post.isLiked ? "fill-current scale-110" : ""}`}
                  />
                  {post.stats?.likes || 0}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className={`gap-2 transition-all duration-300 ${
                    post.isSaved ? "text-blue-600 border-blue-200 bg-blue-50" : ""
                  }`}
                  onClick={() => toggleSave()}
                >
                  <Bookmark
                    size={16}
                    className={`transition-all duration-300 ${post.isSaved ? "fill-current scale-110" : ""}`}
                  />
                  {post.stats?.saves || 0}
                </Button>
              </div>
            </div>
          </div>

          <Separator className="bg-zinc-200" />

          {/* Description / Abstract */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-8 space-y-8">
              <section className="space-y-4">
                <h3 className="text-[10px] font-bold uppercase text-zinc-500 tracking-widest">
                  Abstract / Description
                </h3>
                <div className="prose prose-zinc dark:prose-invert max-w-none">
                  <p className="text-lg font-serif italic text-zinc-700 leading-relaxed">
                    "{post.description || "No description provided for this publication."}"
                  </p>
                </div>
              </section>

              {/* AI Summary Skeleton */}
              <section className="bg-zinc-50 border border-zinc-200 p-6 rounded-sm space-y-4 relative overflow-hidden">
                <div className="flex items-center gap-2 text-zinc-800">
                  <Sparkles size={16} className="text-blue-600" />
                  <h3 className="text-[10px] font-bold uppercase tracking-widest">
                    AI Insights & Summary
                  </h3>
                  <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 border-none text-[8px] h-4 rounded-full px-1.5 font-bold">
                    BETA
                  </Badge>
                </div>
                
                <div className="space-y-3">
                  <div className="h-4 bg-zinc-200/50 rounded-sm animate-pulse w-full" />
                  <div className="h-4 bg-zinc-200/50 rounded-sm animate-pulse w-[92%]" />
                  <div className="h-4 bg-zinc-200/50 rounded-sm animate-pulse w-[85%]" />
                </div>
                
                <p className="text-xs text-zinc-400 italic pt-2">
                  Summarization module initializing... Automated analysis will be available soon.
                </p>
              </section>
            </div>

            {/* Sidebar / Files */}
            <div className="md:col-span-4 space-y-6">
              <section className="border border-zinc-200 p-4 rounded-sm space-y-4">
                <h3 className="text-[10px] font-bold uppercase text-zinc-500 tracking-widest border-b border-zinc-100 pb-2">
                  Artifacts ({post.files?.length || 0})
                </h3>
                
                {post.files && post.files.length > 0 ? (
                  <div className="space-y-3">
                    {post.files.map((file: any) => (
                      <div key={file.id} className="group p-3 bg-white border border-zinc-100 hover:border-zinc-300 transition-all rounded-sm">
                        <div className="flex items-start gap-3">
                          <div className="size-8 bg-zinc-100 flex items-center justify-center rounded text-zinc-500">
                             <FileText size={16} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-zinc-900 truncate uppercase tracking-tighter">
                              {file.fileUrl.split('/').pop() || 'Resource File'}
                            </p>
                            <p className="text-[10px] text-zinc-400 uppercase">
                              {file.fileType}
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-2 mt-3 pt-3 border-t border-zinc-50 opacity-0 group-hover:opacity-100 transition-opacity">
                           <Button size="sm" variant="outline" className="h-7 text-[9px] uppercase font-bold flex-1" asChild>
                             <a href={file.fileUrl} target="_blank" rel="noopener noreferrer">
                               <ExternalLink size={10} className="mr-1" /> View
                             </a>
                           </Button>
                           <Button size="sm" variant="outline" className="h-7 text-[9px] uppercase font-bold flex-1">
                             <Download size={10} className="mr-1" /> Save
                           </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-400 italic">No files attached.</p>
                )}
              </section>

              <section className="bg-zinc-900 text-zinc-100 p-6 space-y-4 rounded-sm shadow-xl shadow-zinc-200/50">
                <div className="flex items-center gap-2">
                  <MessageSquare size={16} className="text-zinc-400" />
                  <h3 className="text-[10px] font-bold uppercase tracking-widest">
                    Community Review
                  </h3>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Join the discussion about this publication. Share your findings or ask the author for clarification.
                </p>
                <Button className="w-full bg-zinc-100 text-zinc-900 hover:bg-zinc-200 text-[10px] font-bold uppercase tracking-wide h-9">
                  Open Discussion
                </Button>
              </section>
            </div>
          </div>
        </article>
      </div>
    </main>
  );
}

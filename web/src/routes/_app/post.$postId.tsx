import { InlineLoader, Loader } from "@/components/loader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { UserAvatar } from "@/components/user-avatar";
import { useUser, type Post } from "@/hooks/use-user";
import { api } from "@/lib/api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  Clock,
  ExternalLink,
  Eye,
  FileText,
  Heart,
  ShieldX,
  Sparkles,
  Image as ImageIcon,
} from "lucide-react";
import { 
    Brain as Psychology 
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import type { RootState } from "@/store";
import {
  initializePost,
  toggleLike as toggleLikeAction,
  toggleSave as toggleSaveAction,
} from "@/store/interactions-slice";
import { useEffect, useRef, useState } from "react";
import { useToast } from "@/components/ui/use-toast";
import { 
    Dialog, 
    DialogContent, 
    DialogDescription, 
    DialogHeader, 
    DialogTitle, 
    DialogTrigger 
} from "@/components/ui/dialog";

export const Route = createFileRoute("/_app/post/$postId")({
  component: PostDetailComponent,
});

function PostDetailComponent() {
  const { postId } = Route.useParams();
  const queryClient = useQueryClient();
  const { data: currentUser } = useUser();
  const { toast } = useToast();
  const hasRecorded = useRef(false);
  const [peerReview, setPeerReview] = useState<any>(null);
  const dispatch = useDispatch();

  const {
    data: post,
    isPending,
    isError,
  } = useQuery<Post>({
    queryKey: ["post", postId],
    queryFn: async () => {
      const response = await api.get(`/posts/${postId}`);
      return response.data;
    },
  });

  const interaction = useSelector((state: RootState) => state.interactions[postId ?? ""]);

  // Record view on mount
  useEffect(() => {
    if (postId && !hasRecorded.current) {
      hasRecorded.current = true;
      api.post(`/posts/${postId}/view`).catch(() => {});
    }
  }, [postId]);

  useEffect(() => {
    if (post && postId) {
      dispatch(
        initializePost({
          id: postId,
          isLiked: post.isLiked || false,
          isSaved: post.isSaved || false,
          likes: post.stats?.likes || 0,
          saves: post.stats?.saves || 0,
          views: post.stats?.views || 0,
        })
      );
    }
  }, [dispatch, post, postId]);

  const currentIsLiked = interaction?.isLiked ?? post?.isLiked ?? false;
  const currentIsSaved = interaction?.isSaved ?? post?.isSaved ?? false;
  const currentLikes = interaction?.likesCount ?? post?.stats?.likes ?? 0;
  const currentSaves = interaction?.savesCount ?? post?.stats?.saves ?? 0;

  const { mutate: mutatePeerReview, isPending: isReviewing } = useMutation({
    mutationFn: async () => {
        const response = await api.post(`/posts/${postId}/peer-review`);
        return response.data;
    },
    onSuccess: (data) => {
        setPeerReview(data);
        toast({
            title: "Peer Review Completed",
            description: "AI has successfully simulated a professional review of your work."
        });
    },
    onError: (err: any) => {
        toast({
            title: "Review Failed",
            description: err.response?.data?.message || "Failed to generate AI peer review.",
            variant: "destructive"
        });
    }
  });

  useEffect(() => {
    if (post) {
      document.title = `${post.title} | Trackademic`;
    }
  }, [post]);

  const { mutate: toggleLike, isPending: isLiking } = useMutation({
    mutationFn: async () => {
      if (!currentUser) throw new Error("Unauthorized");
      return await api.post(`/actions/like/${postId}`);
    },
    onMutate: () => {
      if (postId) dispatch(toggleLikeAction(postId));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["post", postId] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
    },
    onError: (err: any) => {
        if (postId) dispatch(toggleLikeAction(postId)); // Rollback
        if (err.message === "Unauthorized") {
            toast({
                title: "Authentication required",
                description: "Please log in to like this post.",
                variant: "destructive"
            });
        }
    }
  });

  const { mutate: toggleSave, isPending: isSaving } = useMutation({
    mutationFn: async () => {
        if (!currentUser) throw new Error("Unauthorized");
      return await api.post(`/actions/save/${postId}`);
    },
    onMutate: () => {
      if (postId) dispatch(toggleSaveAction(postId));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["post", postId] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
    },
    onError: (err: any) => {
        if (postId) dispatch(toggleSaveAction(postId)); // Rollback
        if (err.message === "Unauthorized") {
            toast({
                title: "Authentication required",
                description: "Please log in to save this post.",
                variant: "destructive"
            });
        }
    }
  });

  const { mutate: generateInsights, isPending: isGeneratingInsights } =
    useMutation({
      mutationFn: () => api.post(`/posts/${postId}/ai-summary`),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["post", postId] });
      },
    });

  if (isPending) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center">
        <Loader />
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

  const insights = post.insights;
  const insightsStatus = insights?.status || "not_generated";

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
            {post.verificationStatus === "pending" && (
              <div className="flex items-center gap-2 text-sm text-yellow-600 mt-2">
                <Clock size={16} />
                <span>This publication is pending review.</span>
              </div>
            )}
            {post.verificationStatus === "rejected" && (
              <div className="space-y-2 mt-2">
                <div className="flex items-center gap-2 text-sm text-red-600">
                  <ShieldX size={16} />
                  <span className="font-bold">
                    This publication has been rejected.
                  </span>
                </div>
                {post.rejectionReason && (
                  <div className="bg-red-50 border border-red-100 p-3 rounded-sm">
                    <p className="text-xs text-red-800">
                      <span className="font-bold uppercase mr-2">Reason:</span>
                      {post.rejectionReason}
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center gap-4">
                <Popover>
                  <PopoverTrigger asChild>
                    <button className="flex items-center gap-4 hover:opacity-80 transition-opacity text-left">
                      <UserAvatar
                        name={post.author?.name || ""}
                        image={post.author?.image}
                        className="h-10 w-10 border border-zinc-200"
                        fallbackClassName="text-sm"
                      />
                      <div>
                        <p className="text-sm font-bold text-zinc-900 leading-none">
                          {post.author?.name}
                        </p>
                        <p className="text-xs text-zinc-500 italic">
                          @{post.author?.username}
                        </p>
                      </div>
                    </button>
                  </PopoverTrigger>
                  <PopoverContent className="w-80" align="start">
                    <div className="flex gap-4">
                      <UserAvatar
                        name={post.author?.name || ""}
                        image={post.author?.image}
                        className="h-12 w-12 border border-zinc-200"
                        fallbackClassName="text-sm"
                      />
                      <div className="space-y-1">
                        <h4 className="text-sm font-semibold">
                          {post.author?.name}
                        </h4>
                        <p className="text-xs text-muted-foreground">
                          @{post.author?.username}
                        </p>
                        <div className="flex items-center pt-2">
                          <span className="text-xs text-muted-foreground">
                            <span className="font-bold text-foreground">
                              {post.author?.connections || 0}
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
                                username: post.author?.username ?? "unknown",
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
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2">
                <div
                  className="flex items-center text-zinc-500 text-xs font-bold mr-4 gap-1"
                  title="Views"
                >
                  <Eye size={16} />
                  {post.stats?.views || 0}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className={`gap-2 transition-all duration-300 ${
                    currentIsLiked ? "text-red-600 border-red-200 bg-red-50" : ""
                  }`}
                  onClick={() => toggleLike()}
                  disabled={isLiking}
                >
                  <Heart
                    size={16}
                    className={`transition-all duration-300 ${
                      currentIsLiked ? "fill-current scale-110" : ""
                    }`}
                  />
                  {currentLikes}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className={`gap-2 transition-all duration-300 ${
                    currentIsSaved
                      ? "text-blue-600 border-blue-200 bg-blue-50"
                      : ""
                  }`}
                  onClick={() => toggleSave()}
                  disabled={isSaving}
                >
                  <Bookmark
                    size={16}
                    className={`transition-all duration-300 ${
                      currentIsSaved ? "fill-current scale-110" : ""
                    }`}
                  />
                  {currentSaves}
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
                    "
                    {post.description ||
                      "No description provided for this publication."}
                    "
                  </p>
                </div>
              </section>

              {/* AI Summary Section */}
              <section className="bg-zinc-50 border border-zinc-200 p-6 rounded-sm space-y-4 relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-zinc-800">
                    <Sparkles size={16} className="text-blue-600" />
                    <h3 className="text-[10px] font-bold uppercase tracking-widest">
                      AI Insights & Summary
                    </h3>
                    <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 border-none text-[8px] h-4 rounded-full px-1.5 font-bold">
                      BETA
                    </Badge>
                  </div>
                  {(insightsStatus === "completed" ||
                    insightsStatus === "pending") && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs"
                      onClick={() => generateInsights()}
                      disabled={isGeneratingInsights}
                    >
                      {isGeneratingInsights ? (
                        <InlineLoader className="scale-75 mr-2" />
                      ) : null}
                      Regenerate
                    </Button>
                  )}
                </div>

                {insightsStatus === "completed" && insights ? (
                  <div className="space-y-4 text-sm text-zinc-700">
                    <div>
                      <h4 className="font-bold mb-1">Summary</h4>
                      <p className="leading-relaxed">{insights.summary}</p>
                    </div>
                    <div>
                      <h4 className="font-bold mb-2">Key Insights</h4>
                      <ul className="list-disc pl-5 space-y-1">
                        {(insights.insights as string[]).map((insight, i) => (
                          <li key={i}>{insight}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ) : insightsStatus === "pending" ? (
                  <div className="space-y-3">
                    <p className="text-xs text-zinc-500 italic">
                      Generating AI summary and insights. This may take a
                      moment...
                    </p>
                    <div className="h-4 bg-zinc-200/50 rounded-sm animate-pulse w-full" />
                    <div className="h-4 bg-zinc-200/50 rounded-sm animate-pulse w-[92%]" />
                    <div className="h-4 bg-zinc-200/50 rounded-sm animate-pulse w-[85%]" />
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-xs text-zinc-500 mb-2">
                      {insightsStatus === "failed" 
                        ? "Failed to generate AI summary. You can try again below."
                        : "Generate an AI-powered summary and key insights from the abstract and attached documents."
                      }
                    </p>
                    <Button
                      size="sm"
                      onClick={() => generateInsights()}
                      disabled={isGeneratingInsights}
                    >
                      {isGeneratingInsights ? (
                        <InlineLoader className="scale-75 mr-2" />
                      ) : (
                        <Sparkles className="size-3 mr-2" />
                      )}
                      {insightsStatus === "failed" ? "Try Again" : "Generate Insights"}
                    </Button>
                  </div>
                )}
              </section>
            </div>

            {/* Sidebar / Files */}
            <div className="md:col-span-4 space-y-6">
              <section className="border border-zinc-200 dark:border-zinc-800 p-4 rounded-sm space-y-4 bg-white/50 dark:bg-zinc-900/50 backdrop-blur-sm">
                <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2">
                  <h3 className="text-[10px] font-bold uppercase text-zinc-500 tracking-widest">
                    Shared Artifacts ({post.files?.length || 0})
                  </h3>
                </div>

                {post.files && post.files.length > 0 ? (
                  <div className="space-y-3">
                    {post.files.map((file) => {
                      const isPdf = file.fileType === 'pdf';
                      const isImage = file.fileType === 'image';
                      return (
                        <div
                          key={file.id}
                          onClick={() => window.open(file.fileUrl, '_blank')}
                          className="group flex items-center gap-3 p-3 bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 hover:border-blue-200 dark:hover:border-blue-900 transition-all rounded-sm cursor-pointer shadow-sm hover:shadow-md"
                        >
                          <div className={`size-10 flex items-center justify-center rounded-sm transition-colors ${
                              isPdf ? 'bg-red-50 text-red-600' : 
                              isImage ? 'bg-blue-50 text-blue-600' : 
                              'bg-zinc-50 text-zinc-500'
                          }`}>
                            {isPdf ? <FileText size={20} /> : isImage ? <ImageIcon size={20} /> : <FileText size={20} />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate uppercase tracking-tighter group-hover:text-blue-600 transition-colors">
                              {file.fileUrl.split("/").pop() || "Resource File"}
                            </p>
                            <p className="text-[9px] text-zinc-400 uppercase font-bold mt-0.5 tracking-widest">
                              {file.fileType} • CLICK TO VIEW
                            </p>
                          </div>
                          <ExternalLink size={12} className="text-zinc-300 group-hover:text-blue-600 transition-colors opacity-0 group-hover:opacity-100" />
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-400 italic font-serif">
                    No files attached.
                  </p>
                )}
              </section>

              {post.type === 'research' && (
                <section className="bg-zinc-900 text-zinc-100 p-6 space-y-4 rounded-sm shadow-xl shadow-zinc-200/50 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-2 opacity-10">
                        <Sparkles size={80} />
                    </div>
                    
                    <div className="flex items-center gap-2 relative z-10">
                    <Psychology className="size-4 text-blue-400" />
                    <h3 className="text-[10px] font-bold uppercase tracking-widest">
                        AI Peer Review Simulator
                    </h3>
                    </div>
                    
                    <p className="text-xs text-zinc-400 leading-relaxed relative z-10">
                    Get a constructive, simulated peer review from an AI academic expert to improve your draft.
                    </p>

                    {peerReview ? (
                        <div className="space-y-4 mt-4 animate-in fade-in slide-in-from-bottom-2 duration-500 relative z-10">
                            <div className="flex justify-between items-end border-b border-zinc-800 pb-2">
                                <div>
                                    <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-tighter">Readiness Score</p>
                                    <p className="text-2xl font-serif text-blue-400">{peerReview.readinessScore}%</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-tighter">Clarity</p>
                                    <p className="text-sm font-serif">{peerReview.clarityScore}%</p>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <p className="text-[9px] font-bold text-zinc-500 uppercase">Predicted Impact</p>
                                <p className="text-[11px] italic text-zinc-300 leading-relaxed">"{peerReview.academicImpact}"</p>
                            </div>

                            <Dialog>
                                <DialogTrigger asChild>
                                    <Button className="w-full bg-blue-600 text-white hover:bg-blue-700 text-[10px] font-bold uppercase tracking-wide h-9">
                                        View Full Review
                                    </Button>
                                </DialogTrigger>
                                <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                                    <DialogHeader>
                                        <DialogTitle className="font-serif text-2xl italic">Simulated Peer Review</DialogTitle>
                                        <DialogDescription>
                                            Professional feedback based on academic publishing standards.
                                        </DialogDescription>
                                    </DialogHeader>
                                    <div className="space-y-6 mt-4">
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="p-4 bg-green-50/50 rounded-sm border border-green-100">
                                                <h4 className="text-[10px] font-bold text-green-700 uppercase mb-2">Strengths</h4>
                                                <ul className="text-xs space-y-1 text-green-900">
                                                    {peerReview.strengths.map((s: string, i: number) => <li key={i}>• {s}</li>)}
                                                </ul>
                                            </div>
                                            <div className="p-4 bg-red-50/50 rounded-sm border border-red-100">
                                                <h4 className="text-[10px] font-bold text-red-700 uppercase mb-2">Weaknesses</h4>
                                                <ul className="text-xs space-y-1 text-red-900">
                                                    {peerReview.weaknesses.map((w: string, i: number) => <li key={i}>• {w}</li>)}
                                                </ul>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <h4 className="text-[10px] font-bold text-zinc-500 uppercase">Methodology Check</h4>
                                            <p className="text-sm leading-relaxed">{peerReview.methodologyCheck}</p>
                                        </div>

                                        <div className="space-y-3 pt-4 border-t">
                                            <h4 className="text-xs font-bold uppercase">Next Steps & Suggestions</h4>
                                            <div className="space-y-2">
                                                {peerReview.suggestions.map((s: string, i: number) => (
                                                    <div key={i} className="flex gap-3 items-start p-3 bg-zinc-50 rounded-sm">
                                                        <span className="bg-zinc-900 text-white size-5 flex items-center justify-center text-[10px] font-bold rounded-full flex-shrink-0">{i+1}</span>
                                                        <p className="text-xs text-zinc-700">{s}</p>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </DialogContent>
                            </Dialog>
                        </div>
                    ) : (
                        <Button 
                            className="w-full bg-zinc-100 text-zinc-900 hover:bg-zinc-200 text-[10px] font-bold uppercase tracking-wide h-9"
                            onClick={() => mutatePeerReview()}
                            disabled={isReviewing}
                        >
                            {isReviewing ? <InlineLoader className="mr-2" /> : <Sparkles className="size-3 mr-2" />}
                            {isReviewing ? "Simulating Review..." : "Start AI Review"}
                        </Button>
                    )}
                </section>
              )}
            </div>
          </div>
        </article>
      </div>
    </main>
  );
}

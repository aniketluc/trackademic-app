import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { Search, Loader2, Brain, Sparkles, ArrowRight, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useNavigate } from "@tanstack/react-router";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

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

interface SemanticResult {
    answer: string;
    results: Array<{
        id: string;
        title: string;
        relevanceReason: string;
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
  const [isSemantic, setIsSemantic] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 500); // Longer debounce for semantic
    return () => clearTimeout(timer);
  }, [query]);

  const { data, isLoading } = useQuery<SearchResult>({
    queryKey: ["search", debouncedQuery],
    queryFn: async () => {
      if (!debouncedQuery) return { users: [], posts: [] };
      const res = await api.get(`/search?q=${encodeURIComponent(debouncedQuery)}`);
      return res.data;
    },
    enabled: !!debouncedQuery && !isSemantic,
  });

  const { data: semanticData, isLoading: isSemanticLoading } = useQuery<SemanticResult>({
    queryKey: ["search", "semantic", debouncedQuery],
    queryFn: async () => {
        const res = await api.get(`/search/semantic?q=${encodeURIComponent(debouncedQuery)}`);
        return res.data;
    },
    enabled: !!debouncedQuery && isSemantic,
  });

  const isAnyLoading = isLoading || isSemanticLoading;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="sm:max-w-[600px] p-0 gap-0 overflow-hidden top-[20%] translate-y-0">
        <VisuallyHidden>
            <DialogTitle>Search</DialogTitle>
        </VisuallyHidden>
        <div className="flex items-center border-b px-3 h-14 bg-white dark:bg-zinc-900 pr-12">
          <Search className="mr-2 h-5 w-5 shrink-0 opacity-50" />
          <Input
            className="flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none border-none focus-visible:ring-0 placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
            placeholder={isSemantic ? "Ask anything about our research archives..." : "Search users and posts..."}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="flex items-center gap-2 border-l pl-3 ml-2">
            <Brain className={`size-4 ${isSemantic ? 'text-blue-600' : 'text-zinc-400'}`} />
            <Switch checked={isSemantic} onCheckedChange={setIsSemantic} />
          </div>
          {isAnyLoading && <Loader2 className="h-4 w-4 animate-spin ml-2 opacity-50" />}
        </div>

        <button 
          onClick={() => onOpenChange(false)}
          className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground"
        >
          <X className="size-4" />
          <span className="sr-only">Close</span>
        </button>

        <div className="max-h-[500px] overflow-y-auto p-2 bg-[#F9F9F8] dark:bg-zinc-950">
          {!query && (
            <div className="py-12 flex flex-col items-center justify-center text-center px-8">
              <div className="size-12 bg-zinc-100 rounded-full flex items-center justify-center mb-4">
                <Search className="size-6 text-zinc-400" />
              </div>
              <p className="text-sm font-medium text-zinc-900">Search the Academic Archives</p>
              <p className="text-xs text-zinc-500 mt-1 max-w-[240px]">
                {isSemantic 
                    ? "Ask complex questions like 'Who is working on sustainable energy?'" 
                    : "Find students, faculty, and publications by name or title."}
              </p>
            </div>
          )}

          {/* SEMANTIC RESULTS */}
          {isSemantic && semanticData && !isSemanticLoading && (
              <div className="p-4 space-y-6">
                  <div className="bg-white border border-zinc-200 p-4 rounded-sm shadow-sm relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-2 opacity-5">
                          <Sparkles size={40} />
                      </div>
                      <h4 className="text-[10px] font-bold uppercase text-blue-600 mb-2 flex items-center gap-1">
                          <Brain size={12} /> AI Response
                      </h4>
                      <p className="text-sm text-zinc-800 leading-relaxed font-serif italic">
                          "{semanticData.answer}"
                      </p>
                  </div>

                  {semanticData.results.length > 0 && (
                      <div className="space-y-3">
                          <h3 className="px-2 text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                              Matching Publications
                          </h3>
                          {semanticData.results.map((result) => (
                              <div 
                                  key={result.id}
                                  onClick={() => {
                                      navigate({ to: "/post/$postId", params: { postId: result.id } });
                                      onOpenChange(false);
                                  }}
                                  className="bg-white border border-zinc-100 p-3 rounded-sm hover:border-blue-300 cursor-pointer group transition-all"
                              >
                                  <div className="flex justify-between items-start gap-2">
                                      <h5 className="text-sm font-bold text-zinc-900 group-hover:text-blue-900 transition-colors">{result.title}</h5>
                                      <ArrowRight size={14} className="text-zinc-300 group-hover:text-blue-600 shrink-0" />
                                  </div>
                                  <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
                                      <span className="font-bold text-[9px] uppercase text-zinc-400 mr-1">Match Reason:</span>
                                      {result.relevanceReason}
                                  </p>
                              </div>
                          ))}
                      </div>
                  )}
              </div>
          )}

          {/* REGULAR RESULTS */}
          {!isSemantic && query && !isLoading && data?.users.length === 0 && data?.posts.length === 0 && (
             <div className="py-12 text-center text-sm text-muted-foreground font-serif italic">
             No records matching your inquiry were located.
           </div>
          )}

          {!isSemantic && data?.users && data.users.length > 0 && (
            <div className="mb-4">
              <h3 className="px-4 py-2 text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                Investigators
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
                  className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-white border border-transparent hover:border-zinc-200 rounded-sm group transition-all"
                >
                  <UserAvatar
                    name={user.name}
                    image={user.image}
                    className="size-10 rounded-none border border-zinc-100"
                  />
                  <div className="flex flex-col overflow-hidden">
                    <span className="font-bold text-sm truncate group-hover:text-blue-900 transition-colors">
                      {user.name}
                    </span>
                    <span className="text-[10px] text-zinc-500 uppercase font-medium truncate tracking-tight">
                      @{user.username} {user.headline && `• ${user.headline}`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!isSemantic && data?.posts && data.posts.length > 0 && (
            <div>
               <h3 className="px-4 py-2 text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                Publications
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
                  className="flex items-start gap-3 px-4 py-3 cursor-pointer hover:bg-white border border-transparent hover:border-zinc-200 rounded-sm group transition-all"
                >
                  <div className="mt-0.5">
                      <UserAvatar 
                        name={post.author.name}
                        image={post.author.image}
                        className="size-8 rounded-none border border-zinc-100"
                      />
                  </div>
                  <div className="flex flex-col overflow-hidden w-full">
                    <div className="flex items-center justify-between w-full">
                        <span className="font-bold text-sm truncate group-hover:text-blue-900 transition-colors">
                        {post.title}
                        </span>
                        <Badge variant="outline" className="text-[8px] h-4 ml-2 shrink-0 rounded-none uppercase font-bold text-zinc-400">
                            {post.type}
                        </Badge>
                    </div>
                    
                    {post.description && (
                        <span className="text-xs text-zinc-500 truncate max-w-full font-serif italic">
                        "{post.description}"
                        </span>
                    )}
                     <span className="text-[9px] font-bold uppercase text-zinc-400 mt-1 tracking-tighter">
                      Author: {post.author.name}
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

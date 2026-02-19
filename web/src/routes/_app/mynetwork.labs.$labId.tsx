import { Button } from "@/components/ui/button";
import { useUser } from "@/hooks/use-user";
import { api } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { 
    FlaskConical, 
    Users, 
    FileText, 
    Upload, 
    ArrowLeft,
    Shield,
    Calendar,
    MessageSquare,
    ExternalLink
} from "lucide-react";
import { Loader } from "@/components/loader";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_app/mynetwork/labs/$labId")({
  component: LabDetailPage,
});

function LabDetailPage() {
    const { labId } = Route.useParams();
    const { data: currentUser } = useUser();

    const { data: lab, isPending, isError } = useQuery<any>({
        queryKey: ["lab", labId],
        queryFn: async () => {
            const response = await api.get(`/labs/${labId}`);
            return response.data;
        }
    });

    if (isPending) return <div className="min-h-screen flex items-center justify-center"><Loader /></div>;
    if (isError) return <div className="min-h-screen flex items-center justify-center font-serif italic text-zinc-500 text-center px-8">The requested laboratory could not be accessed. You may lack sufficient clearance.</div>;

    const isAdmin = lab.creatorId === currentUser?.id;

    return (
        <main className="min-h-screen bg-[#F9F9F8] dark:bg-zinc-950 text-zinc-900 pb-20">
            <div className="max-w-4xl mx-auto px-4 py-8">
                <Button variant="ghost" asChild className="mb-8 p-0 h-auto hover:bg-transparent text-zinc-500 hover:text-zinc-900 transition-colors">
                    <Link to="/mynetwork">
                        <ArrowLeft className="mr-2 size-4" />
                        <span className="text-xs font-bold uppercase tracking-widest">Back to Network</span>
                    </Link>
                </Button>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12">
                    {/* Main Content */}
                    <div className="md:col-span-8 space-y-12">
                        <div className="space-y-6">
                            <div className="flex items-center gap-3">
                                <Badge variant="outline" className="rounded-none border-blue-200 text-blue-600 bg-blue-50/50 text-[10px] uppercase font-bold tracking-widest px-2">
                                    {lab.department || "General Research"}
                                </Badge>
                                {lab.isPrivate && (
                                    <Badge variant="outline" className="rounded-none border-zinc-200 text-zinc-400 text-[10px] uppercase font-bold tracking-widest px-2">
                                        Private Laboratory
                                    </Badge>
                                )}
                            </div>
                            
                            <h1 className="text-4xl md:text-5xl font-serif leading-tight text-zinc-900">
                                {lab.name}
                            </h1>

                            <p className="text-lg text-zinc-600 font-serif italic leading-relaxed">
                                "{lab.description || "Advancing human knowledge through collaborative investigation and shared evidence."}"
                            </p>

                            <div className="flex items-center gap-6 pt-4 border-t border-zinc-200">
                                <div className="flex items-center gap-2">
                                    <UserAvatar name={lab.creator?.name} image={lab.creator?.image} className="size-6 border border-zinc-200" />
                                    <span className="text-[10px] font-bold uppercase tracking-tighter text-zinc-500">Principal Investigator: <span className="text-zinc-900 ml-1">{lab.creator?.name}</span></span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Calendar size={14} className="text-zinc-400" />
                                    <span className="text-[10px] font-bold uppercase tracking-tighter text-zinc-500">Established: <span className="text-zinc-900 ml-1">{new Date(lab.createdAt).getFullYear()}</span></span>
                                </div>
                            </div>
                        </div>

                        {/* Shared Files Section */}
                        <section className="space-y-6">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <FileText size={18} className="text-zinc-400" />
                                    <h3 className="text-sm font-bold uppercase tracking-widest">Shared Artifacts & Data</h3>
                                </div>
                                {isAdmin && (
                                    <Button size="sm" className="bg-zinc-900 text-white hover:bg-zinc-800 text-[10px] font-bold uppercase tracking-wider h-8">
                                        <Upload size={14} className="mr-2" /> Upload Resource
                                    </Button>
                                )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {lab.files && lab.files.length > 0 ? (
                                    lab.files.map((file: any) => (
                                        <div key={file.id} className="p-4 bg-white border border-zinc-200 rounded-md hover:border-zinc-400 transition-all group">
                                            <div className="flex items-start gap-3">
                                                <div className="p-2 bg-zinc-50 rounded-md text-zinc-400">
                                                    <FileText size={20} />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-xs font-bold text-zinc-900 truncate uppercase tracking-tighter">{file.fileName}</p>
                                                    <p className="text-[9px] text-zinc-400 uppercase font-bold mt-0.5">{file.fileType} • {file.fileSize || "1.2 MB"}</p>
                                                </div>
                                            </div>
                                            <div className="mt-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <Button size="sm" variant="outline" className="h-7 text-[9px] uppercase font-bold flex-1" asChild>
                                                    <a href={file.fileUrl} target="_blank"><ExternalLink size={10} className="mr-1" /> View</a>
                                                </Button>
                                                {isAdmin && (
                                                    <Button size="sm" variant="ghost" className="h-7 text-[9px] uppercase font-bold text-red-600 hover:text-red-700 hover:bg-red-50">Archive</Button>
                                                )}
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="sm:col-span-2 py-12 text-center bg-zinc-50 border border-zinc-100 rounded-md">
                                        <p className="text-xs text-zinc-400 italic font-serif">No shared artifacts have been uploaded to this laboratory yet.</p>
                                    </div>
                                )}
                            </div>
                        </section>
                    </div>

                    {/* Sidebar */}
                    <div className="md:col-span-4 space-y-8 md:sticky md:top-24 h-fit">
                        {/* Members Section */}
                        <section className="bg-white border border-zinc-200 p-6 rounded-md shadow-sm">
                            <div className="flex items-center gap-2 mb-6">
                                <Users size={18} className="text-zinc-400" />
                                <h3 className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Core Members</h3>
                            </div>
                            
                            <div className="space-y-4">
                                {lab.members?.map((member: any) => (
                                    <div key={member.userId} className="flex items-center justify-between">
                                        <Link to="/profile/$username" params={{ username: member.user.username }} className="flex items-center gap-3 group">
                                            <UserAvatar name={member.user.name} image={member.user.image} className="size-8 border border-zinc-100" />
                                            <div>
                                                <p className="text-xs font-bold text-zinc-900 group-hover:underline truncate">{member.user.name}</p>
                                                <p className="text-[9px] text-zinc-400 uppercase font-bold tracking-tighter">{member.role}</p>
                                            </div>
                                        </Link>
                                        {isAdmin && member.userId !== currentUser?.id && (
                                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-zinc-300 hover:text-red-600">×</Button>
                                        )}
                                    </div>
                                ))}
                            </div>

                            {isAdmin && (
                                <Button variant="outline" className="w-full mt-6 text-[10px] font-bold uppercase tracking-wider h-9 border-dashed">
                                    Invite Collaborator
                                </Button>
                            )}
                        </section>

                        {/* Quick Group Actions */}
                        <section className="bg-zinc-900 text-zinc-100 p-6 rounded-md shadow-xl shadow-zinc-200/50 space-y-4">
                            <div className="flex items-center gap-2">
                                <FlaskConical size={16} className="text-blue-400" />
                                <h3 className="text-[10px] font-bold uppercase tracking-widest">Lab Operations</h3>
                            </div>
                            <div className="space-y-2">
                                <Button className="w-full bg-zinc-800 text-white hover:bg-zinc-700 text-[10px] font-bold uppercase tracking-wide h-9 justify-start">
                                    <MessageSquare size={14} className="mr-2" /> Lab Discourse
                                </Button>
                                {!isAdmin && (
                                    <Button variant="outline" className="w-full border-zinc-700 text-zinc-400 hover:bg-zinc-800 hover:text-white text-[10px] font-bold uppercase tracking-wide h-9 justify-start">
                                        Leave Group
                                    </Button>
                                )}
                            </div>
                        </section>
                    </div>
                </div>
            </div>
        </main>
    );
}

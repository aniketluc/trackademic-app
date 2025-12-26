import CreatePostDialog from "@/components/createpost-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { createFileRoute } from "@tanstack/react-router";
import {
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileJson,
  FileSpreadsheet,
  Heart,
  Lock,
  MapPin,
  MessageSquare,
  MoreVertical,
  Pencil,
  Trash2,
} from "lucide-react";
import { Area, AreaChart, ResponsiveContainer } from "recharts";

export const Route = createFileRoute("/_app/profile")({
  component: ProfilePage,
});

export default function ProfilePage() {
  return (
    <main className="min-h-screen bg-[#FDFDFC] text-foreground font-sans">
      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* HEADER: MATCHING HOME/MESSAGES TOP BAR STYLE */}
        <section className="grid grid-cols-12 gap-8 border-b border-zinc-200 pb-12 mb-12">
          <div className="col-span-3">
            <div className="aspect-square bg-zinc-100 border border-zinc-200 relative group">
              <Avatar className="w-full h-full rounded-none">
                <AvatarImage src="https://github.com/shadcn.png" />
                <AvatarFallback className="rounded-none font-serif italic text-4xl">
                  AM
                </AvatarFallback>
              </Avatar>
              {/* EDIT PROFILE PIC */}
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                <Pencil size={24} className="text-white" />
              </div>
            </div>
          </div>

          <div className="col-span-9 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <h1 className="text-3xl font-serif font-bold italic tracking-tight">
                    Dr. Alexander Morgan
                  </h1>
                  <CheckCircle2 size={20} className="text-emerald-500" />
                </div>
                <Button variant="secondary">
                  <Pencil size={12} className="mr-2" /> Edit Profile
                </Button>
              </div>

              <p className="text-[12px] font-medium text-zinc-400 uppercase tracking-wide">
                Principal Investigator / Oncology Division / CERN
              </p>

              <div className="flex items-center gap-6 text-[10px] font-bold text-zinc-600 uppercase tracking-tighter">
                <span className="flex items-center gap-1">
                  <MapPin size={12} /> Geneva, CH
                </span>
                <span className="flex items-center gap-1">
                  <Clock size={12} /> Last active: 2h ago
                </span>
                {/* VIEWER ACTIVITY */}
                <span className="flex items-center gap-1 text-emerald-500 bg-emerald-50 px-2 py-0.5">
                  <Eye size={12} /> 3 Peers viewing profile
                </span>
              </div>
            </div>

            <p className="text-md text-zinc-500 font-serif italic leading-relaxed max-w-3xl mt-6">
              "Investigating AI-driven diagnostics for early-stage cellular
              mutations. Specializing in decentralized identity management for
              peer review."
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
                <ManageablePost
                  type="RESEARCH"
                  title="Decentralized Identity Protocols in Peer-to-Peer Scholar Networks"
                  date="DEC 12, 2025"
                  isPublic={true}
                  stats={{ likes: 156, comments: 22 }}
                />
                <ManageablePost
                  type="ACHIEVEMENT"
                  title="Awarded 2025 Innovation Grant in Medical Diagnostics"
                  date="NOV 05, 2025"
                  isPublic={false}
                  stats={{ likes: 420, comments: 89 }}
                />
              </TabsContent>

              <TabsContent
                value="activity"
                className="border-none p-0 outline-none ring-0"
              >
                {/* Activity log items would go here */}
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
                    <p className="text-4xl font-serif italic">1,402</p>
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
                <div className="grid grid-cols-2 gap-2">
                  <Button className="flex items-center justify-center gap-2 bg-zinc-800 p-3 text-[10px] font-bold uppercase hover:bg-zinc-700 transition-all border border-zinc-700">
                    <FileSpreadsheet size={14} /> Excel
                  </Button>
                  <Button className="flex items-center justify-center gap-2 bg-zinc-800 p-3 text-[10px] font-bold uppercase hover:bg-zinc-700 transition-all border border-zinc-700">
                    <FileJson size={14} /> JSON
                  </Button>
                </div>
                {/* AUTO-CV GENERATION */}
                <Button className="w-full bg-emerald-500 text-zinc-950 font-bold uppercase text-[10px] h-11 hover:bg-emerald-400">
                  <Download size={14} className="mr-2" /> Auto-Generate CV
                </Button>
              </div>
            </section>
            <div className="p-6 bg-zinc-50 border border-zinc-100">
              <h4 className="text-[12px] font-bold uppercase tracking-wide text-zinc-600 mb-4">
                External Links
              </h4>
              <div className="space-y-3">
                <a
                  href="#"
                  className="flex items-center justify-between text-sm text-zinc-600 hover:text-zinc-900 group "
                >
                  Google Scholar{" "}
                  <ExternalLink
                    size={12}
                    className="opacity-0 group-hover:opacity-100 transition-opacity"
                  />
                </a>
                <a
                  href="#"
                  className="flex items-center justify-between text-sm text-zinc-600 hover:text-zinc-900 group "
                >
                  ORCID iD{" "}
                  <ExternalLink
                    size={12}
                    className="opacity-0 group-hover:opacity-100 transition-opacity"
                  />
                </a>
              </div>
            </div>
            <CreatePostDialog />
          </div>
        </div>
      </div>
    </main>
  );
}

// MATCHING FEED ITEM STYLE FROM HOME PAGE
function ManageablePost({ type, title, date, isPublic, stats }: any) {
  return (
    <div className="group space-y-4 border-b border-zinc-100 pb-10 last:border-0">
      <div className="flex items-center justify-between text-[10px] font-bold uppercase text-zinc-500">
        <div className="flex items-center gap-4">
          <span className="text-zinc-900">{type}</span>
          <span>/</span>
          <span>{date}</span>
          <span className="flex items-center gap-1">
            {isPublic ? (
              <Lock size={10} className="opacity-0" />
            ) : (
              <Lock size={10} />
            )}
            {isPublic ? "PUBLIC" : "PRIVATE"}
          </span>
        </div>
        {/* EDIT/DELETE ACTIONS */}
        <div className="flex gap-3">
          <button className="cursor-pointer text-zinc-900">
            <Pencil size={16} />
          </button>
          <button className="cursor-pointer text-red-500">
            <Trash2 size={16} />
          </button>
          <button className="cursor-pointer text-zinc-900">
            <MoreVertical size={16} />
          </button>
        </div>
      </div>

      <h3 className="text-xl font-serif italic font-medium leading-tight group-hover:text-zinc-500 transition-colors cursor-pointer decoration-zinc-200 underline-offset-8">
        {title}
      </h3>

      <div className="flex gap-6 pt-2">
        <div className="flex items-center gap-1.5 text-[10px] font-bold text-zinc-400">
          <Heart size={12} /> {stats.likes}
        </div>
        <div className="flex items-center gap-1.5 text-[10px] font-bold text-zinc-400">
          <MessageSquare size={12} /> {stats.comments}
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

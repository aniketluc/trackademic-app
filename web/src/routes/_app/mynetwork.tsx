import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { createFileRoute } from "@tanstack/react-router";
import { Fingerprint, MessageSquare } from "lucide-react";
export const Route = createFileRoute("/_app/mynetwork")({
  component: MyNetworkPage,
});

export default function MyNetworkPage() {
  return (
    <div className="min-h-screen bg-[#F9F9F8] text-zinc-900">
      {/* Sub-Header Stat Bar: 
        Aligns with the max-width of your NavHeader (6xl) 
      */}
      <div className="border-b border-zinc-200 bg-white/50 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 h-24 flex items-center gap-16">
          <header className="flex gap-12 items-end">
            <NetworkStat label="Colleagues" value="428" />
            <NetworkStat label="Pending Requests" value="03" highlight />
            <NetworkStat label="Co-Authors" value="15" />
          </header>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 items-start">
          {/* LEFT: DIRECTORY (Pinned Sidebar) */}
          <aside className="md:col-span-3 space-y-10 md:sticky md:top-28">
            {/* <section className="space-y-6">
              <h3 className="text-[10px] font-bold uppercase tracking-[0.3em] text-zinc-400">
                Directory Index
              </h3>
              <nav className="flex flex-col gap-1">
                <IndexLink label="All Investigators" count="428" active />
                <IndexLink label="In-Department" count="156" />
                <IndexLink label="External Peers" count="84" />
                <IndexLink label="Lab Staff" count="12" />
              </nav>
            </section> */}

            {/* Verification Badge: Now matches the 'Sigma' box style */}
            <section className="p-6 bg-zinc-900 text-zinc-100 rounded-none shadow-2xl">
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
          </aside>

          {/* RIGHT: REGISTRY LIST (The List View) */}
          <div className="md:col-span-9 space-y-1">
            <div className="flex text-[10px] uppercase font-bold text-zinc-400 px-6 mb-4">
              <span className="flex-1">Investigator / Affiliation</span>
              <span className="w-1/3">Academic Field</span>
              <span className="w-32 text-right">Protocol</span>
            </div>

            <div className="bg-white border border-zinc-200 rounded-md">
              <PeerRow
                name="Dr. Elena Vance"
                institution="Johns Hopkins University"
                field="Oncology / AI"
                isConnected={false}
              />
              <PeerRow
                name="Prof. Silas K. Vance"
                institution="Stanford University"
                field="Computer Science"
                isConnected={true}
              />
              <PeerRow
                name="Dr. Aris Thorne"
                institution="CERN / Geneva"
                field="Theoretical Physics"
                isConnected={false}
              />
              <PeerRow
                name="Dr. Mira Jain"
                institution="MIT Media Lab"
                field="Data Science / Ethics"
                isConnected={true}
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

// Reusable UI Components for consistency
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

// function IndexLink({
//   label,
//   count,
//   active = false,
// }: {
//   label: string;
//   count: string;
//   active?: boolean;
// }) {
//   return (
//     <button
//       className={`
//       group flex items-center justify-between px-3 py-2.5 transition-all rounded-none
//       ${
//         active
//           ? "bg-zinc-100 text-zinc-900"
//           : "text-zinc-400 hover:text-zinc-600 hover:bg-zinc-50"
//       }
//     `}
//     >
//       <span className="text-xs font-bold uppercase tracking-widest flex items-center gap-3">
//         <div
//           className={`size-1.5 rounded-full ${
//             active ? "bg-zinc-900" : "bg-transparent border border-zinc-300"
//           }`}
//         />
//         {label}
//       </span>
//       <span className="text-[10px] font-serif italic opacity-60">
//         ({count})
//       </span>
//     </button>
//   );
// }

function PeerRow({
  name,
  institution,
  field,
  isConnected,
}: {
  name: string;
  institution: string;
  field: string;
  isConnected: boolean;
}) {
  return (
    <div className="flex items-center p-6 hover:bg-zinc-50/50 transition-all border-b border-zinc-100 last:border-0 group">
      <div className="flex-1 flex items-center gap-4">
        <Avatar className="size-11 ">
          <AvatarImage
            src={`https://ui-avatars.com/api/?name=${encodeURIComponent(
              name
            )}&background=random`}
            className="object-cover"
          />
          <AvatarFallback className="font-serif italic text-xs">
            {name.split(" ").pop()?.charAt(0)}
          </AvatarFallback>
        </Avatar>
        <div>
          <h3 className="font-serif text-lg leading-tight group-hover:underline decoration-zinc-300 underline-offset-4 cursor-pointer">
            {name}
          </h3>
          <p className="text-[10px] text-zinc-400 uppercase tracking-wide italic font-medium">
            {institution}
          </p>
        </div>
      </div>

      <div className="w-1/3">
        <span className="text-xs font-bold uppercase tracking-tighter text-zinc-500 bg-zinc-100 px-2 py-1">
          {field}
        </span>
      </div>

      <div className="w-32 flex justify-end gap-2">
        {isConnected ? (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon">
                  <MessageSquare size={16} />
                </Button>
              </TooltipTrigger>
              <TooltipContent className="rounded-none bg-zinc-900 text-[10px] uppercase tracking-widest">
                <p>Send Message</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ) : (
          <Button
            variant="outline"
            className="h-9 px-4 text-[10px] font-bold uppercase tracking-wide transition-all"
          >
            Connect
          </Button>
        )}
      </div>
    </div>
  );
}

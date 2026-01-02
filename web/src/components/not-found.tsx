import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  return (
    <div className="min-h-screen bg-[#F9F9F8] dark:bg-zinc-950 flex flex-col items-center justify-center p-6 text-zinc-900 dark:text-zinc-100">
      <div className="max-w-md w-full space-y-8">
        {/* Flat Terminal-style Header */}
        <div className="border border-zinc-200 dark:border-zinc-800 p-8 space-y-6">
          <div className="space-y-2">
            <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-400">
              System_Error: 0x404
            </p>
            <h1 className="text-6xl font-serif italic tracking-tighter">
              404
            </h1>
          </div>

          <div className="h-px bg-zinc-200 dark:bg-zinc-800 w-full" />

          <div className="space-y-4">
            <p className="text-sm font-medium leading-relaxed text-zinc-600 dark:text-zinc-400">
              The requested index could not be located in the central repository. The record may have been moved or deleted.
            </p>
            
            <div className="flex items-center gap-2">
              <div className="size-1.5 bg-zinc-900 dark:bg-white rounded-none animate-pulse" />
              <p className="text-[10px] font-mono uppercase text-zinc-400">
                Awaiting_New_Command...
              </p>
            </div>
          </div>
        </div>

        {/* Flat Actions */}
        <div className="flex flex-col gap-3">
          <Button 
            asChild 
            variant="outline" 
            className="h-12 rounded-none border-zinc-900 dark:border-white hover:bg-zinc-900 hover:text-white dark:hover:bg-white dark:hover:text-zinc-900 transition-colors uppercase text-[10px] font-bold tracking-widest shadow-none"
          >
            <Link to="/">
              <ArrowLeft className="mr-2 size-3" />
              Back to Feed
            </Link>
          </Button>
          
          <Button 
            asChild 
            variant="ghost" 
            className="h-12 rounded-none hover:bg-zinc-100 dark:hover:bg-zinc-900 uppercase text-[10px] font-bold tracking-widest shadow-none"
          >
            <Link to="/explore">
              View Archive
            </Link>
          </Button>
        </div>
      </div>

      {/* Minimal Footer */}
      <div className="mt-12">
        <p className="text-[9px] font-mono text-zinc-300 uppercase tracking-widest">
          Trackademic // Data_Governance_Protocol
        </p>
      </div>
    </div>
  );
};

export default NotFound;

import { Button } from "@/components/ui/button";
import { createFileRoute } from "@tanstack/react-router";
import {
  Bookmark,
  Eye,
  FileSearch,
  GraduationCap,
  Heart,
  Plus,
  TrendingUp,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react"; // Add this import
import { useState } from "react";

export const Route = createFileRoute("/_app/")({
  component: HomeComponent,
});

export default function HomeComponent() {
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
                <ShortcutButton icon={<Bookmark size={16} />} label="Library" />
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

              <div className="group cursor-pointer border-l-2 border-zinc-900 pl-6 py-2 hover:bg-zinc-100/50 transition-colors">
                <span className="text-[10px] font-bold text-blue-600 uppercase tracking-tighter mb-2 block">
                  Computer Science / AI
                </span>
                <h3 className="font-serif text-2xl leading-tight mb-2 group-hover:underline decoration-1 underline-offset-4">
                  Transformer-based Architectures in Protein Folding: A
                  Longitudinal Meta-Analysis
                </h3>
                <div className="flex items-center gap-4 text-xs text-zinc-500">
                  <span className="font-medium text-zinc-900 underline underline-offset-2">
                    Dr. Aris Thorne
                  </span>
                  <span>•</span>
                  <span>89 Citations</span>
                </div>
              </div>
            </section>

            <div className="h-px bg-zinc-200 w-full" />

            {/* MAIN FEED - Animated Scroll List */}
            <section className="space-y-12">
              <FeedItem
                author="Dr. Sarah Chen"
                dept="IT / Cybersecurity"
                time="2h ago"
                title="Decentralized Identity Protocols in Peer-to-Peer Scholar Networks"
                abstract="This paper explores the integration of zero-knowledge proofs within institutional identity management systems to ensure researcher anonymity during peer review..."
              />

              <FeedItem
                author="Dr. Sarah Chen"
                dept="IT / Cybersecurity"
                time="2h ago"
                title="Decentralized Identity Protocols in Peer-to-Peer Scholar Networks"
                abstract="This paper explores the integration of zero-knowledge proofs within institutional identity management systems to ensure researcher anonymity during peer review..."
              />

              <FeedItem
                author="Dr. Sarah Chen"
                dept="IT / Cybersecurity"
                time="2h ago"
                title="Decentralized Identity Protocols in Peer-to-Peer Scholar Networks"
                abstract="This paper explores the integration of zero-knowledge proofs within institutional identity management systems to ensure researcher anonymity during peer review..."
              />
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

// SUB-COMPONENTS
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

function FeedItem({ author, dept, time, title, abstract }: any) {
  // States to track both counts and "active" status
  const [likeState, setLikeState] = useState({
    count: 128,
    active: false,
    dir: "up" as "up" | "down",
  });
  const [saveState, setSaveState] = useState({
    count: 45,
    active: false,
    dir: "up" as "up" | "down",
  });
  const views = 902;

  const toggleAction = (
    state: { count: number; active: boolean; dir: "up" | "down" },
    setter: React.Dispatch<
      React.SetStateAction<{
        count: number;
        active: boolean;
        dir: "up" | "down";
      }>
    >
  ) => {
    if (state.active) {
      // Revert action (Slide Down)
      setter({ count: state.count - 1, active: false, dir: "down" });
    } else {
      // Perform action (Slide Up)
      setter({ count: state.count + 1, active: true, dir: "up" });
    }
  };

  return (
    <motion.div
      // Animation logic
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.6, ease: [0.215, 0.61, 0.355, 1] }} // "Cubic-out" for satisfying snap
      className="space-y-4 group border-b pb-12 last:border-0"
    >
      <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-zinc-400">
        <div className="flex gap-2 items-center">
          <span className="text-zinc-900">{author}</span>
          <span>/</span>
          <span>{dept}</span>
        </div>
        <span>{time}</span>
      </div>
      <h3 className="font-serif text-2xl group-hover:text-blue-900 transition-colors cursor-pointer leading-tight">
        {title}
      </h3>
      <p className="text-sm text-zinc-600 leading-relaxed line-clamp-3 font-serif italic">
        "{abstract}"
      </p>
      <div className="flex justify-between pt-2">
        <div className="flex gap-2">
          <button className="text-[10px] font-bold uppercase tracking-widest hover:text-zinc-900 text-zinc-400 border-b border-transparent hover:border-zinc-900 pb-1 transition-all">
            Read Abstract
          </button>
          <button className="text-[10px] font-bold uppercase tracking-widest hover:text-zinc-900 text-zinc-400 border-b border-transparent hover:border-zinc-900 pb-1 transition-all">
            Cite
          </button>
        </div>
        <div className="flex items-center gap-4 select-none">
          {/* LIKE TOGGLE */}
          <button
            onClick={() => toggleAction(likeState, setLikeState)}
            className="group flex items-center gap-1.5 transition-colors"
          >
            <Heart
              className={`size-4 transition-all duration-300 ${
                likeState.active
                  ? "text-red-500 fill-red-500 scale-110"
                  : "text-zinc-400 group-hover:text-red-400"
              }`}
            />
            <RollingNumber value={likeState.count} direction={likeState.dir} />
          </button>

          {/* SAVE TOGGLE */}
          <button
            onClick={() => toggleAction(saveState, setSaveState)}
            className="group flex items-center gap-1.5 transition-colors"
          >
            <Bookmark
              className={`size-4 transition-all duration-300 ${
                saveState.active
                  ? "text-blue-500 fill-blue-500 scale-110"
                  : "text-zinc-400 group-hover:text-blue-400"
              }`}
            />
            <RollingNumber value={saveState.count} direction={saveState.dir} />
          </button>

          {/* VIEWS (STATIC) */}
          <div className="flex items-center gap-1.5">
            <Eye className="size-4 text-zinc-400" />
            <RollingNumber value={views} direction="up" />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function AnimatedDigit({
  digit,
  direction,
}: {
  digit: string;
  direction: "up" | "down";
}) {
  return (
    <div className="relative h-[14px] w-[7px] overflow-hidden">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={digit}
          initial={{ y: direction === "up" ? 14 : -14, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: direction === "up" ? -14 : 14, opacity: 0 }}
          transition={{
            type: "spring",
            stiffness: 400,
            damping: 30,
            mass: 0.8,
          }}
          className="absolute inset-0 flex items-center justify-center text-[11px] font-bold leading-none text-zinc-600 tabular-nums"
        >
          {digit}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}

function RollingNumber({
  value,
  direction,
}: {
  value: number;
  direction: "up" | "down";
}) {
  return (
    <div className="flex">
      {value
        .toString()
        .split("")
        .map((digit, i) => (
          <AnimatedDigit
            key={`${i}-${digit}`}
            digit={digit}
            direction={direction}
          />
        ))}
    </div>
  );
}

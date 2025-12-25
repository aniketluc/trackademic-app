import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createFileRoute } from "@tanstack/react-router";
import { Filter, Globe, Library, Sparkles } from "lucide-react";

export const Route = createFileRoute("/_app/explore")({
  component: ExploreComponent,
});

function ExploreComponent() {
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
          </aside>

          {/* CENTER: DISCOVERY STREAM */}
          <div className="md:col-span-6 space-y-12">
            {/* FEATURED DISCOVERY */}
            <section className="bg-zinc-900 text-zinc-100 p-8 relative overflow-hidden">
              <Sparkles className="absolute -right-4 -top-4 size-24 text-zinc-800 opacity-50" />
              <div className="relative z-10">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-400">
                  Featured Symposium
                </span>
                <h2 className="font-serif text-3xl italic mt-2 mb-4">
                  The Ethics of Neural Networks in Clinical Oncology
                </h2>
                <p className="text-sm text-zinc-400 leading-relaxed mb-6 font-serif">
                  Join 500+ investigators for a live cross-disciplinary debate
                  on the future of AI-driven diagnostics.
                </p>
                <Button className="rounded-none bg-white text-zinc-900 hover:bg-zinc-200 uppercase text-[10px] font-bold tracking-widest px-6 h-10">
                  Register for Event
                </Button>
              </div>
            </section>

            {/* EXPLORE FEED */}
            <section className="space-y-12 pt-4">
              <h3 className="font-serif text-xl italic border-b border-zinc-200 pb-2">
                Recently Indexed
              </h3>

              <ExploreItem
                type="Publication"
                title="Advanced Cryptographic Protocols for Institutional Data Sharing"
                authors="Dr. Helena Vance, Dr. Silas K."
                tags={["Cybersecurity", "Blockchain"]}
                impact="High-Impact Factor"
              />

              <ExploreItem
                type="Dataset"
                title="Longitudinal Study of Cellular Mutation in Post-Treatment Oncology Patients"
                authors="Oncology Division / ScholarGraph Research"
                tags={["Biology", "Data Set"]}
                impact="Peer Reviewed"
              />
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
function CategoryLink({ label, count, active = false }: any) {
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

function TrendingTopic({ topic, change }: any) {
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

function ExploreItem({ type, title, authors, tags, impact }: any) {
  return (
    <div className="group border-b border-zinc-100 pb-10">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-[9px] font-bold uppercase tracking-widest bg-zinc-900 text-white px-2 py-0.5">
          {type}
        </span>
        <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-400">
          {impact}
        </span>
      </div>
      <h4 className="font-serif text-2xl leading-tight mb-2 group-hover:text-zinc-600 transition-colors cursor-pointer">
        {title}
      </h4>
      <p className="text-xs text-zinc-500 mb-4 font-serif italic">{authors}</p>
      <div className="flex gap-2">
        {tags.map((tag: string) => (
          <span
            key={tag}
            className="text-[10px] text-zinc-400 border border-zinc-200 px-2 py-0.5 uppercase tracking-tighter"
          >
            #{tag}
          </span>
        ))}
      </div>
    </div>
  );
}

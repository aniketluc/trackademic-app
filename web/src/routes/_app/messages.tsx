import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createFileRoute } from "@tanstack/react-router";
import {
  MoreVertical,
  Paperclip,
  Plus,
  Search,
  Send,
  ShieldCheck,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";

export const Route = createFileRoute("/_app/messages")({
  component: MessagesPage,
});

export default function MessagesPage() {
  const [selectedPeer, setSelectedPeer] = useState("Dr. Elena Vance");

  return (
    <main className="h-[calc(100vh-3.6rem)] bg-background overflow-hidden flex flex-col font-sans">
      <div className="max-w-7xl mx-auto w-full flex-1 flex overflow-hidden border-x border-border">
        {/* LEFT: INBOX DIRECTORY */}
        <aside className="w-80 md:w-96 border-r border-border flex flex-col bg-white">
          <div className="p-5 border-b border-border space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold tracking-tight text-foreground">
                Messages
              </h2>
              <Button
                size="icon"
                variant="ghost"
                className="size-8 rounded-full"
              >
                <Plus size={18} />
              </Button>
            </div>
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
              <Input
                placeholder="Search archive..."
                className="w-full bg-secondary/50 border-none rounded-full py-2 pl-10 pr-4 text-sm focus:ring-1 focus:ring-primary/20 outline-none transition-all placeholder:text-muted-foreground/60"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            <ChatThread
              name="Dr. Elena Vance"
              lastMsg="The metadata for the protein folding study is ready."
              time="12m"
              active={selectedPeer === "Dr. Elena Vance"}
              isVerified={true}
              onClick={() => setSelectedPeer("Dr. Elena Vance")}
            />
            <ChatThread
              name="Prof. Silas K. Vance"
              lastMsg="Have you checked the latest grant status?"
              time="2h"
              active={selectedPeer === "Prof. Silas K. Vance"}
              isVerified={true}
              onClick={() => setSelectedPeer("Prof. Silas K. Vance")}
            />
          </div>
        </aside>

        {/* RIGHT: CONVERSATION VIEW */}
        <section className="flex-1 flex flex-col bg-secondary/10">
          {/* Active Peer Header */}
          <header className="h-16 border-b border-border px-6 flex items-center justify-between bg-white/80 backdrop-blur-md sticky top-0 z-10">
            <div className="flex items-center gap-3">
              <Avatar className="size-9 border border-border">
                <AvatarImage
                  src={`https://ui-avatars.com/api/?name=${encodeURIComponent(
                    selectedPeer
                  )}&background=random`}
                  className="object-cover"
                />
                <AvatarFallback className="bg-primary/5 text-primary text-xs font-bold uppercase">
                  {selectedPeer.charAt(4)}
                </AvatarFallback>
              </Avatar>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-bold text-foreground leading-none">
                    {selectedPeer}
                  </h3>
                  <ShieldCheck size={14} className="text-primary" />
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                  <div className="size-1.5 rounded-full bg-emerald-500" />
                  <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                    Online
                  </span>
                </div>
              </div>
            </div>
            <Button variant="ghost" size="icon" className="rounded-full">
              <MoreVertical size={18} className="text-muted-foreground" />
            </Button>
          </header>

          {/* Message List */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6 flex flex-col">
            <div className="flex justify-center mb-4">
              <span className="text-[10px] font-bold text-muted-foreground/50 uppercase  bg-secondary/50 px-3 py-1 rounded-full">
                December 25, 2025
              </span>
            </div>

            <MessageBubble
              content="Dr. Morgan, I've reviewed the decentralized protocols you posted on the feed."
              time="10:42 AM"
              isOwn={false}
            />
            <MessageBubble
              content="Thank you, Elena. Did the zero-knowledge proof verification pass through the API?"
              time="10:45 AM"
              isOwn={true}
            />
            <MessageBubble
              content="Yes, confirmed. I'll export the data in JSON for your review tonight."
              time="10:46 AM"
              isOwn={false}
            />
          </div>

          {/* Clean Input Area */}
          <div className="p-4 bg-white border-t border-border">
            <div className="max-w-3xl mx-auto flex items-end gap-2 bg-secondary/40 rounded-2xl p-2 pr-3">
              <Button
                variant="ghost"
                size="icon"
                className="rounded-full text-muted-foreground shrink-0"
              >
                <Paperclip size={20} />
              </Button>
              <Input
                placeholder="Message..."
                className="flex-1 bg-transparent focus-visible:border-none focus-visible:ring-0 outline-none shadow-none border-none focus:ring-0 resize-none text-sm py-2 px-2 min-h-[40px] max-h-[150px] placeholder:text-muted-foreground/60"
              />
              <motion.button
                whileTap={{ scale: 0.9 }}
                className="size-9 bg-primary text-white rounded-full flex items-center justify-center shrink-0 shadow-lg shadow-primary/20 hover:opacity-90 transition-all"
              >
                <Send size={18} />
              </motion.button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

// COMPONENTS

function ChatThread({ name, lastMsg, time, active, isVerified, onClick }: any) {
  return (
    <button
      onClick={onClick}
      className={`w-full p-4 flex gap-3 text-left transition-all border-b border-border/40 ${
        active ? "bg-primary/5" : "bg-transparent hover:bg-secondary/30"
      }`}
    >
      <Avatar className="size-12 shrink-0 border border-border/50 shadow-sm">
        <AvatarImage
          src={`https://ui-avatars.com/api/?name=${encodeURIComponent(
            name
          )}&background=random`}
          className="object-cover"
        />
        <AvatarFallback className="bg-white font-serif italic text-sm">
          {name.charAt(4)}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-baseline mb-1">
          <div className="flex items-center gap-1">
            <span
              className={`text-sm tracking-tight truncate ${
                active
                  ? "font-bold text-foreground"
                  : "font-semibold text-muted-foreground group-hover:text-foreground"
              }`}
            >
              {name}
            </span>
            {isVerified && <ShieldCheck size={12} className="text-primary" />}
          </div>
          <span className="text-[10px] font-medium text-muted-foreground/60">
            {time}
          </span>
        </div>
        <p
          className={`text-xs truncate leading-snug ${
            active ? "text-foreground font-medium" : "text-muted-foreground"
          }`}
        >
          {lastMsg}
        </p>
      </div>
    </button>
  );
}

function MessageBubble({ content, time, isOwn }: any) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex ${isOwn ? "justify-end" : "justify-start"}`}
    >
      <div
        className={`max-w-[80%] md:max-w-[60%] flex flex-col ${
          isOwn ? "items-end" : "items-start"
        }`}
      >
        <div
          className={`
          px-4 py-2.5 text-sm leading-relaxed
          ${
            isOwn
              ? "bg-primary text-white rounded-2xl rounded-tr-none shadow-sm shadow-primary/10"
              : "bg-white text-foreground border border-border rounded-2xl rounded-tl-none shadow-sm"
          }
        `}
        >
          {content}
        </div>
        <span className="text-[10px] mt-1.5 font-bold text-muted-foreground/40 uppercase tracking-tighter">
          {time}
        </span>
      </div>
    </motion.div>
  );
}

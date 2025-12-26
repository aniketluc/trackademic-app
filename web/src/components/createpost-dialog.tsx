"use client";

import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerOverlay,
  DrawerPortal,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import {
  ArrowRight,
  FileIcon,
  Globe,
  Lock,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { motion, type Variants } from "motion/react";
import * as React from "react";
import { Input } from "./ui/input";
import { Kbd } from "./ui/kbd";
import { Label } from "./ui/label";
import { RadioGroup, RadioGroupItem } from "./ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Textarea } from "./ui/textarea";

// High-end Spring Physics
const transition = {
  type: "spring",
  stiffness: 300,
  damping: 30,
  mass: 0.8,
} as const;

// Stagger Logic for the "Cascade" effect

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.1,
    },
  },
};

const itemVariants: Variants = {
  hidden: { y: 20, opacity: 0 },
  visible: { y: 0, opacity: 1, transition },
};

export default function CreatePostDialog() {
  const [isOpen, setIsOpen] = React.useState(false);

  const [files, setFiles] = React.useState<
    { id: string; name: string; size: string }[]
  >([]);

  // Compact handle for file simulation

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files).map((f) => ({
        id: Math.random().toString(36),
        name: f.name,
        size: (f.size / 1024 / 1024).toFixed(2) + "MB",
      }));

      setFiles((prev) => [...prev, ...newFiles]);
    }
  };

  return (
    <Drawer open={isOpen} onOpenChange={setIsOpen}>
      <DrawerTrigger asChild>
        <Button>
          <Plus
            size={14}
            className="group-hover:rotate-90 transition-transform duration-300"
          />
          New Publication
        </Button>
      </DrawerTrigger>

      <DrawerPortal>
        <DrawerOverlay className="fixed inset-0 bg-zinc-950/40 backdrop-blur-[2px] z-50" />

        <DrawerContent className="mx-auto max-w-2xl bg-white border-t border-zinc-200 rounded-t-[32px] shadow-2xl outline-none">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate={isOpen ? "visible" : "hidden"}
            className="p-8 pb-12 space-y-8 overflow-y-scroll"
          >
            {/* HEADER SECTION */}
            <motion.div
              variants={itemVariants}
              className="flex items-center justify-between border-b border-zinc-100 pb-5"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Sparkles size={12} className="text-zinc-400" />

                  <DrawerTitle className="text-[10px] font-black uppercase tracking-wide text-zinc-400">
                    Archive / New_Index
                  </DrawerTitle>
                </div>

                <p className="text-2xl font-serif font-bold text-zinc-900 leading-none">
                  Upload Research Publication/Achievement
                </p>
              </div>

              <DrawerClose asChild>
                <div className="flex flex-col items-center gap-4">
                  <p className="text-muted-foreground text-sm">
                    <Kbd>Esc</Kbd>
                  </p>
                </div>
              </DrawerClose>
            </motion.div>

            {/* FORM BODY: STAGGERED ELEMENTS */}

            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <motion.div variants={itemVariants} className="space-y-2">
                  <label className="text-[12px] font-bold uppercase tracking-wide text-zinc-500">
                    Publication Type
                  </label>

                  <Select>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Post" />
                    </SelectTrigger>

                    <SelectContent>
                      <SelectItem value="research">
                        Research Publication
                      </SelectItem>

                      <SelectItem value="achievement">Achievement</SelectItem>
                    </SelectContent>
                  </Select>
                </motion.div>

                <motion.div variants={itemVariants} className="space-y-3">
                  <label className="text-[12px] font-bold uppercase tracking-wide text-zinc-500">
                    Security Visibility
                  </label>

                  <RadioGroup
                    defaultValue="public"
                    className="grid grid-cols-2 gap-4"
                  >
                    {/* PUBLIC OPTION */}

                    <div className="relative group">
                      <RadioGroupItem
                        value="public"
                        id="public"
                        className="peer sr-only"
                      />

                      <Label
                        htmlFor="public"
                        className="flex items-center justify-between p-2.5 border border-zinc-200 cursor-pointer transition-all duration-200

        peer-data-[state=checked]:border-zinc-900 peer-data-[state=checked]:bg-zinc-50/50 rounded-md"
                      >
                        <div className="flex items-center gap-3">
                          <Globe
                            size={16}
                            className="text-zinc-400 peer-data-[state=checked]:text-zinc-900"
                          />

                          <span className="text-[11px] font-bold uppercase tracking-tight">
                            Public
                          </span>
                        </div>

                        {/* THE FILLED RADIO INDICATOR */}

                        <div
                          className="size-4 rounded-full border border-zinc-300 flex items-center justify-center

          peer-data-[state=checked]:border-zinc-900 peer-data-[state=checked]:bg-white transition-all"
                        >
                          <div className="size-2 rounded-full bg-zinc-900 scale-0 peer-data-[state=checked]:scale-100 transition-transform duration-200" />
                        </div>
                      </Label>
                    </div>

                    {/* PRIVATE OPTION */}

                    <div className="relative group">
                      <RadioGroupItem
                        value="private"
                        id="private"
                        className="peer sr-only"
                      />

                      <Label
                        htmlFor="private"
                        className="flex items-center justify-between p-2.5 border border-zinc-200 cursor-pointer transition-all duration-200

        peer-data-[state=checked]:border-zinc-900 peer-data-[state=checked]:bg-zinc-50/50 rounded-md"
                      >
                        <div className="flex items-center gap-3">
                          <Lock
                            size={16}
                            className="text-zinc-400 peer-data-[state=checked]:text-zinc-900"
                          />

                          <span className="text-[11px] font-bold uppercase tracking-tight">
                            Private
                          </span>
                        </div>

                        {/* THE FILLED RADIO INDICATOR */}

                        <div
                          className="size-4 rounded-full border border-zinc-300 flex items-center justify-center

          peer-data-[state=checked]:border-zinc-900 peer-data-[state=checked]:bg-white transition-all"
                        >
                          <div className="size-2 rounded-full bg-zinc-900 scale-0 peer-data-[state=checked]:scale-100 transition-transform duration-200" />
                        </div>
                      </Label>
                    </div>
                  </RadioGroup>
                </motion.div>
              </div>

              <motion.div variants={itemVariants} className="space-y-2">
                <label className="text-[12px] font-bold uppercase tracking-wide text-zinc-500">
                  Full Publication Title
                </label>

                <Input
                  placeholder="e.g. Decentralized Identity Protocols..."
                  className="w-full "
                />
              </motion.div>

              <motion.div variants={itemVariants} className="space-y-2">
                <label className="text-[12px] font-bold uppercase tracking-wide text-zinc-500">
                  Abstract Summary
                </label>

                <Textarea
                  rows={3}
                  placeholder="Briefly state the research impact..."
                  className="w-full leading-relaxed font-medium resize-none"
                />
              </motion.div>

              <motion.div variants={itemVariants} className="space-y-2">
                <label className="text-[12px] font-bold uppercase tracking-wide text-zinc-500">
                  Supporting Documents (Max 5MB)
                </label>

                <div className="group relative border-2 border-dashed border-zinc-100 rounded-2xl p-4 bg-zinc-50/30 hover:bg-zinc-50 hover:border-zinc-300 transition-all text-center">
                  <input
                    type="file"
                    multiple
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    onChange={handleUpload}
                  />

                  <div className="flex flex-col items-center gap-1">
                    <UploadCloud
                      size={20}
                      className="text-zinc-400 group-hover:text-zinc-900 transition-colors"
                    />

                    <p className="text-[11px] font-medium text-zinc-500">
                      Drop manuscripts or{" "}
                      <span className="text-zinc-900 font-bold underline">
                        browse
                      </span>
                    </p>
                  </div>
                </div>

                {/* COMPACT FILE LIST */}

                {files.length > 0 && (
                  <div className="grid grid-cols-2 gap-2 mt-3">
                    {files.map((file) => (
                      <div
                        key={file.id}
                        className="flex items-center justify-between p-2 bg-white border border-zinc-100 rounded-lg"
                      >
                        <div className="flex items-center gap-2 overflow-hidden">
                          <FileIcon
                            size={14}
                            className="text-zinc-400 shrink-0"
                          />

                          <div className="truncate text-[10px]">
                            <p className="font-bold truncate text-zinc-700">
                              {file.name}
                            </p>

                            <p className="text-zinc-400 tracking-tighter">
                              {file.size}
                            </p>
                          </div>
                        </div>

                        <button
                          onClick={() =>
                            setFiles((f) => f.filter((x) => x.id !== file.id))
                          }
                          className="text-zinc-300 hover:text-red-500 transition-colors"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            </div>

            {/* FOOTER ACTIONS */}

            <motion.div
              variants={itemVariants}
              className="flex items-center justify-between pt-6 border-t border-zinc-50"
            >
              <div className="flex items-center gap-2 text-[12px] font-bold text-emerald-600 bg-emerald-100/50 px-3 py-1.5 border border-emerald-100/50 rounded-sm">
                <ShieldCheck size={12} className="animate-pulse" /> API_VERIFY:
                ENABLED
              </div>

              <div className="flex gap-3">
                <DrawerClose asChild>
                  <Button variant="ghost">Cancel</Button>
                </DrawerClose>

                <Button className="flex items-center gap-2 group ">
                  Commit Entry{" "}
                  <ArrowRight
                    size={14}
                    className="group-hover:translate-x-1 transition-transform"
                  />
                </Button>
              </div>
            </motion.div>
          </motion.div>
        </DrawerContent>
      </DrawerPortal>
    </Drawer>
  );
}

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
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useUser, type Post } from "@/hooks/use-user";
import { api } from "@/lib/api";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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
import { InlineLoader } from "@/components/loader";
import { motion, type Variants } from "motion/react";
import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

// High-end Spring Physics
const transition = {
  type: "spring",
  stiffness: 300,
  damping: 30,
  mass: 0.8,
} as const;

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

const postSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Abstract summary is required"),
  type: z.enum(["research", "achievement"]),
  visibility: z.enum(["public", "private"]),
});

type PostFormData = z.infer<typeof postSchema>;

interface CreatePostDialogProps {
  className?: string;
  post?: Post; // The post object to edit
  trigger?: React.ReactNode;
}

export default function CreatePostDialog({
  className,
  post,
  trigger,
}: CreatePostDialogProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [files, setFiles] = React.useState<File[]>([]);
  const [fileError, setFileError] = React.useState<string | null>(null);
  const queryClient = useQueryClient();
  const { data: user } = useUser();

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<PostFormData>({
    resolver: zodResolver(postSchema),
    defaultValues: {
      title: post?.title || "",
      description: post?.description || "",
      type: post?.type || "research",
      visibility: post?.visibility || "public",
    },
  });

  React.useEffect(() => {
    if (isOpen) {
      reset({
        title: post?.title || "",
        description: post?.description || "",
        type: post?.type || "research",
        visibility: post?.visibility || "public",
      });
      setFiles([]);
      setFileError(null);
    }
  }, [isOpen, post, reset]);

  const mutation = useMutation({
    mutationFn: async (data: PostFormData) => {
      const formData = new FormData();
      formData.append("title", data.title);
      formData.append("description", data.description);
      formData.append("type", data.type);
      formData.append("visibility", data.visibility);

      files.forEach((file) => {
        formData.append("files", file);
      });

      if (post) {
        // Edit mode
        const response = await api.put<Post>(`/posts/${post.id}`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        return response.data;
      } else {
        // Create mode
        const response = await api.post<Post>("/posts", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        return response.data;
      }
    },
    onSuccess: (updatedPost) => {
      setIsOpen(false);
      // Directly update the cache for an instant UI change
      queryClient.setQueryData(
        ["profile", `@${user?.username}`],
        (oldData: { posts: Post[] } | undefined) => {
          if (!oldData) return oldData;
          // If we are editing, find and replace the post
          if (post) {
            const newPosts = oldData.posts.map((p: Post) =>
              p.id === updatedPost.id ? updatedPost : p
            );
            return { ...oldData, posts: newPosts };
          } else {
            // If we are creating, add the new post to the top
            return { ...oldData, posts: [updatedPost, ...oldData.posts] };
          }
        }
      );
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["posts", "explore"] });
    },
    onError: () => {
      // If the mutation fails, invalidate to be safe and refetch from server
      queryClient.invalidateQueries({ queryKey: ["profile", `@${user?.username}`] });
    }
  });

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    if (e.target.files) {
      const incomingFiles = Array.from(e.target.files);
      const allFiles = [...files, ...incomingFiles];

      const pdfDocs = allFiles.filter(f => 
        f.type === "application/pdf" || 
        f.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      );
      const images = allFiles.filter(f => f.type.startsWith("image/"));
      const invalid = allFiles.filter(f => !pdfDocs.includes(f) && !images.includes(f));

      if (invalid.length > 0) {
        setFileError("Only PDF, DOCX, and images are allowed.");
        return;
      }

      if (pdfDocs.length > 1) {
        setFileError("Only 1 PDF/DOCX document is allowed.");
        return;
      }

      if (images.length > 4) {
        setFileError("Maximum 4 images allowed.");
        return;
      }

      setFiles(allFiles);
    }
  };

  const onSubmit = (data: PostFormData) => {
    if (files.length === 0) {
      setFileError("At least one supporting document is required.");
      return;
    }
    mutation.mutate(data);
  };

  return (
    <Drawer open={isOpen} onOpenChange={setIsOpen}>
      <DrawerTrigger asChild>
        {trigger ? (
          trigger
        ) : (
          <Button className={className}>
            <Plus
              size={14}
              className="mr-2 group-hover:rotate-90 transition-transform duration-300"
            />
            New Publication
          </Button>
        )}
      </DrawerTrigger>

      <DrawerPortal>
        <DrawerOverlay className="fixed inset-0 bg-zinc-950/40 backdrop-blur-[2px] z-50" />

        <DrawerContent className="mx-auto max-w-2xl bg-white border-t border-zinc-200 rounded-t-[32px] shadow-2xl outline-none max-h-[90vh]">
          <motion.form
            variants={containerVariants}
            initial="hidden"
            animate={isOpen ? "visible" : "hidden"}
            className="p-8 pb-12 space-y-8 overflow-y-auto h-full"
            onSubmit={handleSubmit(onSubmit)}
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
                    {post ? "Archive / Edit_Index" : "Archive / New_Index"}
                  </DrawerTitle>
                </div>

                <p className="text-2xl font-serif font-bold text-zinc-900 leading-none">
                  {post
                    ? "Edit Research Publication"
                    : "Upload Research Publication"}
                </p>
              </div>

              <DrawerClose asChild>
                <div className="flex flex-col items-center gap-4 cursor-pointer">
                  <p className="text-muted-foreground text-sm">
                    <Kbd>Esc</Kbd>
                  </p>
                </div>
              </DrawerClose>
            </motion.div>

            {/* FORM BODY */}
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <motion.div variants={itemVariants} className="space-y-2">
                  <label className="text-[12px] font-bold uppercase tracking-wide text-zinc-500">
                    Publication Type
                  </label>

                  <Controller
                    control={control}
                    name="type"
                    render={({ field }) => (
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select Type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="research">
                            Research Publication
                          </SelectItem>
                          <SelectItem value="achievement">
                            Achievement
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                </motion.div>

                <motion.div variants={itemVariants} className="space-y-3">
                  <label className="text-[12px] font-bold uppercase tracking-wide text-zinc-500">
                    Security Visibility
                  </label>

                  <Controller
                    control={control}
                    name="visibility"
                    render={({ field }) => (
                      <RadioGroup
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        className="grid grid-cols-2 gap-4"
                      >
                        <div className="relative group">
                          <RadioGroupItem
                            value="public"
                            id="public"
                            className="peer sr-only"
                          />
                          <Label
                            htmlFor="public"
                            className="flex items-center justify-between p-2.5 border border-zinc-200 cursor-pointer transition-all duration-200 peer-data-[state=checked]:border-zinc-900 peer-data-[state=checked]:bg-zinc-50/50 rounded-md"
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
                            <div className="size-4 rounded-full border border-zinc-300 flex items-center justify-center peer-data-[state=checked]:border-zinc-900 peer-data-[state=checked]:bg-white transition-all">
                              <div className="size-2 rounded-full bg-zinc-900 scale-0 peer-data-[state=checked]:scale-100 transition-transform duration-200" />
                            </div>
                          </Label>
                        </div>

                        <div className="relative group">
                          <RadioGroupItem
                            value="private"
                            id="private"
                            className="peer sr-only"
                          />
                          <Label
                            htmlFor="private"
                            className="flex items-center justify-between p-2.5 border border-zinc-200 cursor-pointer transition-all duration-200 peer-data-[state=checked]:border-zinc-900 peer-data-[state=checked]:bg-zinc-50/50 rounded-md"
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
                            <div className="size-4 rounded-full border border-zinc-300 flex items-center justify-center peer-data-[state=checked]:border-zinc-900 peer-data-[state=checked]:bg-white transition-all">
                              <div className="size-2 rounded-full bg-zinc-900 scale-0 peer-data-[state=checked]:scale-100 transition-transform duration-200" />
                            </div>
                          </Label>
                        </div>
                      </RadioGroup>
                    )}
                  />
                </motion.div>
              </div>

              <motion.div variants={itemVariants} className="space-y-2">
                <label className="text-[12px] font-bold uppercase tracking-wide text-zinc-500">
                  Full Publication Title
                </label>
                <Input
                  placeholder="e.g. Decentralized Identity Protocols..."
                  className="w-full"
                  {...register("title")}
                />
                {errors.title && (
                  <p className="text-xs text-red-500">{errors.title.message}</p>
                )}
              </motion.div>

              <motion.div variants={itemVariants} className="space-y-2">
                <label className="text-[12px] font-bold uppercase tracking-wide text-zinc-500">
                  Abstract Summary
                </label>
                <Textarea
                  rows={3}
                  placeholder="Briefly state the research impact..."
                  className="w-full leading-relaxed font-medium resize-none"
                  {...register("description")}
                />
                {errors.description && (
                  <p className="text-xs text-red-500">{errors.description.message}</p>
                )}
              </motion.div>

              <motion.div variants={itemVariants} className="space-y-2">
                <label className="text-[12px] font-bold uppercase tracking-wide text-zinc-500">
                  Supporting Documents (Max 5MB)
                </label>

                <div className="group relative border-2 border-dashed border-zinc-100 rounded-2xl p-4 bg-zinc-50/30 hover:bg-zinc-50 hover:border-zinc-300 transition-all text-center">
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.docx,image/*"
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
                    <p className="text-[10px] text-zinc-400">
                      1 PDF/DOCX + Up to 4 Images
                    </p>
                  </div>
                </div>

                {fileError && (
                  <p className="text-xs text-red-500 font-medium">{fileError}</p>
                )}

                {/* COMPACT FILE LIST */}
                {files.length > 0 && (
                  <div className="grid grid-cols-2 gap-2 mt-3">
                    {files.map((file, i) => (
                      <div
                        key={i}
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
                              {(file.size / 1024 / 1024).toFixed(2)} MB
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setFiles((f) => f.filter((_, idx) => idx !== i))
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
                  <Button variant="ghost" type="button">
                    Cancel
                  </Button>
                </DrawerClose>

                <Button
                  type="submit"
                  className="flex items-center gap-2 group"
                  disabled={mutation.isPending}
                >
                  {mutation.isPending ? (
                    <InlineLoader className="scale-75 white-loader" />
                  ) : (
                    <>
                        {post ? "Update Entry" : "Commit Entry"}{" "}
                        <ArrowRight
                            size={14}
                            className="group-hover:translate-x-1 transition-transform"
                        />
                    </>
                  )}
                </Button>
              </div>
            </motion.div>
          </motion.form>
        </DrawerContent>
      </DrawerPortal>
    </Drawer>
  );
}
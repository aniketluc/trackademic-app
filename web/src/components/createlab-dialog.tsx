"use client";

import { InlineLoader } from "@/components/loader";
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
import { api } from "@/lib/api";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  FlaskConical,
  Globe,
  Lock,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { motion, type Variants } from "motion/react";
import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { useToast } from "@/components/ui/use-toast";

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

const labSchema = z.object({
  name: z.string().min(1, "Lab name is required"),
  description: z.string().min(1, "Mission statement is required"),
  department: z.string().min(1, "Discipline is required"),
  isPrivate: z.boolean(),
});

type LabFormData = z.infer<typeof labSchema>;

interface CreateLabDialogProps {
  className?: string;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export default function CreateLabDialog({
  className,
  trigger,
  open: controlledOpen,
  onOpenChange: setControlledOpen,
}: CreateLabDialogProps) {
  const [internalOpen, setInternalOpen] = React.useState(false);
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setIsOpen = setControlledOpen !== undefined ? setControlledOpen : setInternalOpen;
  
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<LabFormData>({
    resolver: zodResolver(labSchema),
    defaultValues: {
      name: "",
      description: "",
      department: "",
      isPrivate: false,
    },
  });

  React.useEffect(() => {
    if (isOpen) {
      reset({
        name: "",
        description: "",
        department: "",
        isPrivate: false,
      });
    }
  }, [isOpen, reset]);

  const mutation = useMutation({
    mutationFn: async (data: LabFormData) => {
      const response = await api.post("/labs", data);
      return response.data;
    },
    onSuccess: () => {
      setIsOpen(false);
      queryClient.invalidateQueries({ queryKey: ["labs"] });
      toast({
        title: "Research Lab Established",
        description: "Your virtual laboratory is now active and ready for collaboration."
      });
    },
    onError: (err: any) => {
        toast({
            title: "Establishment Failed",
            description: err.response?.data?.message || "Failed to create research lab.",
            variant: "destructive"
        });
    }
  });

  const onSubmit = (data: LabFormData) => {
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
            Establish Lab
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
                  <FlaskConical size={12} className="text-zinc-400" />

                  <DrawerTitle className="text-[10px] font-black uppercase tracking-wide text-zinc-400">
                    Network / Establish_Lab
                  </DrawerTitle>
                </div>

                <p className="text-2xl font-serif font-bold text-zinc-900 leading-none">
                  Start a Research Group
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
                    Academic Discipline
                  </label>

                  <Controller
                    control={control}
                    name="department"
                    render={({ field }) => (
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select Discipline" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="Computer Science">Computer Science</SelectItem>
                            <SelectItem value="Information Technology">Information Technology</SelectItem>
                            <SelectItem value="Mechanical">Mechanical</SelectItem>
                            <SelectItem value="Electronics">Electronics</SelectItem>
                            <SelectItem value="Biotechnology">Biotechnology</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                  {errors.department && (
                    <p className="text-xs text-red-500">{errors.department.message}</p>
                  )}
                </motion.div>

                <motion.div variants={itemVariants} className="space-y-3">
                  <label className="text-[12px] font-bold uppercase tracking-wide text-zinc-500">
                    Access Level
                  </label>

                  <Controller
                    control={control}
                    name="isPrivate"
                    render={({ field }) => (
                      <RadioGroup
                        onValueChange={(val) => field.onChange(val === "private")}
                        defaultValue={field.value ? "private" : "public"}
                        className="grid grid-cols-2 gap-4"
                      >
                        <div className="relative group">
                          <RadioGroupItem
                            value="public"
                            id="lab-public"
                            className="peer sr-only"
                          />
                          <Label
                            htmlFor="lab-public"
                            className="flex items-center justify-between p-2.5 border-2 border-zinc-200 cursor-pointer transition-all duration-200 peer-data-[state=checked]:border-zinc-900 peer-data-[state=checked]:bg-zinc-200/50 rounded-md"
                          >
                            <div className="flex items-center gap-3">
                              <Globe
                                size={16}
                                className="text-zinc-400 peer-data-[state=checked]:text-zinc-900"
                              />
                              <span className="text-[11px] font-bold uppercase tracking-tight">
                                Open
                              </span>
                            </div>
                          </Label>
                        </div>

                        <div className="relative group">
                          <RadioGroupItem
                            value="private"
                            id="lab-private"
                            className="peer sr-only"
                          />
                          <Label
                            htmlFor="lab-private"
                            className="flex items-center justify-between p-2.5 border-2 border-zinc-200 cursor-pointer transition-all duration-200 peer-data-[state=checked]:border-zinc-900 peer-data-[state=checked]:bg-zinc-200/50 rounded-md"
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
                          </Label>
                        </div>
                      </RadioGroup>
                    )}
                  />
                </motion.div>
              </div>

              <motion.div variants={itemVariants} className="space-y-2">
                <label className="text-[12px] font-bold uppercase tracking-wide text-zinc-500">
                  Laboratory Name
                </label>
                <Input
                  placeholder="e.g. Quantum Computing Research Group"
                  className="w-full"
                  {...register("name")}
                />
                {errors.name && (
                  <p className="text-xs text-red-500">{errors.name.message}</p>
                )}
              </motion.div>

              <motion.div variants={itemVariants} className="space-y-2">
                <label className="text-[12px] font-bold uppercase tracking-wide text-zinc-500">
                  Mission Statement
                </label>
                <Textarea
                  rows={4}
                  placeholder="Briefly describe the research goals and focus of this group..."
                  className="w-full leading-relaxed font-medium resize-none"
                  {...register("description")}
                />
                {errors.description && (
                  <p className="text-xs text-red-500">
                    {errors.description.message}
                  </p>
                )}
              </motion.div>
            </div>

            {/* FOOTER ACTIONS */}
            <motion.div
              variants={itemVariants}
              className="flex items-center justify-between pt-6 border-t border-zinc-50"
            >
              <div className="flex items-center gap-2 text-[12px] font-bold text-blue-600 bg-blue-100/50 px-3 py-1.5 border border-blue-100/50 rounded-sm">
                <ShieldCheck size={12} className="animate-pulse" /> NETWORK_SECURE:
                ACTIVE
              </div>

              <div className="flex gap-3">
                <Button variant="ghost" type="button" onClick={() => setIsOpen(false)}>
                  Cancel
                </Button>

                <Button
                  type="submit"
                  className="flex items-center gap-2 group"
                  disabled={mutation.isPending}
                >
                  {mutation.isPending ? (
                    <InlineLoader className="scale-75 white-loader" />
                  ) : (
                    <>
                      Establish Lab{" "}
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

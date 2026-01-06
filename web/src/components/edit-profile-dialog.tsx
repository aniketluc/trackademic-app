import { InlineLoader } from "@/components/loader";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { User } from "@/hooks/use-user";
import { api } from "@/lib/api";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { PlusCircle, Trash2 } from "lucide-react";
import { useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { z } from "zod";

const profileFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  headline: z
    .string()
    .max(100, "Headline must be 100 characters or less.")
    .optional(),
  department: z
    .string()
    .max(100, "Department must be 100 characters or less.")
    .optional(),
  bio: z.string().max(500, "Bio must be 500 characters or less.").optional(),
  location: z
    .string()
    .max(100, "Location must be 100 characters or less.")
    .optional(),
  links: z
    .array(
      z.object({
        id: z.string().optional(),
        type: z.string().min(1, "Link type is required."),
        url: z.string().url("Please enter a valid URL."),
      })
    )
    .optional(),
});

type ProfileFormData = z.infer<typeof profileFormSchema>;

interface EditProfileDialogProps {
  user: User;
  trigger?: React.ReactNode;
  onOpenChange?: (open: boolean) => void;
  open?: boolean;
}

export function EditProfileDialog({
  user,
  trigger,
  open,
  onOpenChange,
}: EditProfileDialogProps) {
  const queryClient = useQueryClient();
  const [internalOpen, setInternalOpen] = useState(false);

  const handleOpenChange = (open: boolean) => {
    setInternalOpen(open);
    onOpenChange?.(open);
  };

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: user.name || "",
      headline: user.headline || "",
      department: user.department || "",
      bio: user.bio || "",
      location: user.location || "",
      links: user.links || [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "links",
  });

  const mutation = useMutation({
    mutationFn: async (data: ProfileFormData) => {
      const res = await api.patch("/profile/me", data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["me"] });
      window.dispatchEvent(new Event("user-updated"));
      handleOpenChange(false);
    },
  });

  const onSubmit = (data: ProfileFormData) => {
    mutation.mutate(data);
  };

  return (
    <Dialog open={open ?? internalOpen} onOpenChange={handleOpenChange}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit profile</DialogTitle>
          <DialogDescription>
            Make changes to your profile here. Click save when you're done.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="grid gap-4 py-4 max-h-[70vh] overflow-y-auto pr-4"
        >
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="name" className="text-right">
              Name
            </Label>
            <Input id="name" {...register("name")} className="col-span-3" />
            {errors.name && (
              <p className="col-span-4 text-xs text-red-500 text-right">
                {errors.name.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="headline" className="text-right">
              Headline
            </Label>
            <Input
              id="headline"
              {...register("headline")}
              className="col-span-3"
            />
          </div>

          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="department" className="text-right">
              Department
            </Label>
            <Input
              id="department"
              {...register("department")}
              className="col-span-3"
            />
          </div>

          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="location" className="text-right">
              Location
            </Label>
            <Input
              id="location"
              {...register("location")}
              className="col-span-3"
            />
          </div>

          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="bio" className="text-right">
              Bio
            </Label>
            <Textarea id="bio" {...register("bio")} className="col-span-3" />
          </div>

          <div>
            <Label>External Links</Label>
            <div className="space-y-2 mt-2">
              {fields.map((field, index) => (
                <div key={field.id} className="flex gap-2 items-start">
                  <div className="flex-1 grid grid-cols-3 gap-2">
                    <Input
                      placeholder="Type (e.g. LinkedIn)"
                      {...register(`links.${index}.type`)}
                      className="col-span-1"
                    />
                    <Input
                      placeholder="https://..."
                      {...register(`links.${index}.url`)}
                      className="col-span-2"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => remove(index)}
                  >
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                </div>
              ))}
              {errors.links && (
                <p className="text-xs text-red-500 text-right">
                  Please check your links for errors.
                </p>
              )}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={() => append({ type: "", url: "" })}
            >
              <PlusCircle className="h-4 w-4 mr-2" /> Add Link
            </Button>
          </div>

          <DialogFooter className="mt-4">
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? (
                <InlineLoader className="scale-75" />
              ) : (
                "Save Changes"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

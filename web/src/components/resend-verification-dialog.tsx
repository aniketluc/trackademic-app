import { useState } from "react"
import { Loader2, Mail } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/components/ui/use-toast"
import { api } from "@/lib/api"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation } from "@tanstack/react-query"
import { useForm } from "react-hook-form"
import { z } from "zod"

interface ResendVerificationDialogProps {
  trigger?: React.ReactNode
  defaultEmail?: string
}

const resendSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
})

type ResendFormData = z.infer<typeof resendSchema>

export function ResendVerificationDialog({ 
  trigger, 
  defaultEmail = "" 
}: ResendVerificationDialogProps) {
  const [open, setOpen] = useState(false)
  const { toast } = useToast()

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ResendFormData>({
    resolver: zodResolver(resendSchema),
    defaultValues: {
      email: defaultEmail,
    },
    values: {
      email: defaultEmail, // Update form when prop changes
    }
  })

  const {
    mutate: resendVerification,
    isPending,
    isSuccess,
    reset: resetMutation,
  } = useMutation({
    mutationFn: async (data: ResendFormData) => {
      const response = await api.post("/auth/resend-verification", data)
      return response.data
    },
    onSuccess: () => {
      toast({
        title: "Verification Email Sent",
        description: "Please check your inbox for the verification link",
      })
      setTimeout(() => {
        setOpen(false)
        resetMutation() // Reset success state
      }, 2000)
    },
    onError: (error) => {
      console.error("Resend failed:", error)
      toast({
        title: "Failed to Send",
        description: "Unable to send verification email. Please try again.",
        variant: "destructive",
      })
    }
  })

  const onSubmit = (data: ResendFormData) => {
    resendVerification(data)
  }

  // Reset form when dialog opens/closes
  const onOpenChange = (newOpen: boolean) => {
    setOpen(newOpen)
    if (!newOpen) {
      setTimeout(() => {
        resetMutation()
        reset()
      }, 300)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Resend Verification Email
          </DialogTitle>
          <DialogDescription>
            Enter your email address to receive a new verification link.
          </DialogDescription>
        </DialogHeader>
        
        {isSuccess ? (
          <div className="text-center py-6">
            <div className="text-green-600 text-lg font-medium mb-2">
              Email Sent Successfully!
            </div>
            <p className="text-muted-foreground text-sm">
              Check your inbox for the verification link.
            </p>
          </div>
        ) : (
          <form 
            onSubmit={(e) => {
              e.stopPropagation()
              handleSubmit(onSubmit)(e)
            }} 
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="user@university.edu"
                {...register("email")}
                disabled={isPending}
              />
              {errors.email && (
                <p className="text-sm text-red-500">{errors.email.message}</p>
              )}
            </div>
            
            <div className="flex gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={isPending}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isPending}
                className="flex-1"
              >
                {isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  "Send Email"
                )}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
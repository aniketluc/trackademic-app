import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { InlineLoader } from "@/components/loader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useEffect } from "react";

export const Route = createFileRoute("/resend-verification")({
  component: ResendVerificationComponent,
});

const resendSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
});

type ResendFormData = z.infer<typeof resendSchema>;

function ResendVerificationComponent() {
  useEffect(() => {
    document.title = "Resend Verification | Trackademic";
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResendFormData>({
    resolver: zodResolver(resendSchema),
  });

  const {
    mutate: resendVerification,
    isPending,
    isSuccess,
  } = useMutation({
    mutationFn: async (data: ResendFormData) => {
      const response = await api.post("/auth/resend-verification", data);
      return response.data;
    },
  });

  const onSubmit = (data: ResendFormData) => {
    resendVerification(data);
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen w-full flex flex-col md:flex-row bg-[#F9F9F8] dark:bg-zinc-950">
        <div className="hidden md:flex md:w-1/2 bg-zinc-900 p-12 flex-col justify-between text-zinc-100">
          <div className="flex items-center gap-2 font-serif text-2xl tracking-tight">
            <div className="size-8 border border-zinc-700 flex items-center justify-center rounded-sm">
              <span className="text-sm italic">Σ</span>
            </div>
            <span>TrackAdemic</span>
          </div>
          <div className="max-w-md space-y-6">
            <h1 className="text-4xl font-serif leading-tight">
              "Check your inbox."
            </h1>
            <p className="text-zinc-400 italic text-sm">
              Verification email has been sent to your address.
            </p>
          </div>
          <div className="text-xs text-zinc-500 uppercase tracking-widest flex gap-8">
            <span>Secure</span>
            <span>Verified</span>
            <span>Academic</span>
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="w-full max-w-md space-y-8 text-center">
            <div className="flex justify-center mb-6">
              <div className="h-16 w-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-500" />
              </div>
            </div>
            <h2 className="text-2xl font-serif font-medium text-zinc-900 dark:text-zinc-100">
              Email Sent Successfully!
            </h2>
            <p className="text-zinc-500 dark:text-zinc-400">
              We've sent a verification link to your email address. Please check your inbox (and spam folder) to verify your account.
            </p>
            <div className="pt-6">
              <Button asChild className="w-full h-12 text-sm uppercase tracking-wide font-bold">
                <Link to="/login" search={{ redirect: undefined }}>Return to Login</Link>
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-4">
              Didn't receive the email?{" "}
              <button 
                onClick={() => window.location.reload()} 
                className="underline hover:text-zinc-900 dark:hover:text-zinc-100"
              >
                Try again
              </button>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-[#F9F9F8] dark:bg-zinc-950">
      {/* Left Side: Editorial/Branding */}
      <div className="hidden md:flex md:w-1/2 bg-zinc-900 p-12 flex-col justify-between text-zinc-100">
        <div className="flex items-center gap-2 font-serif text-2xl tracking-tight">
          <div className="size-8 border border-zinc-700 flex items-center justify-center rounded-sm">
            <span className="text-sm italic">Σ</span>
          </div>
          <span>TrackAdemic</span>
        </div>

        <div className="max-w-md space-y-6">
          <h1 className="text-4xl font-serif leading-tight">
            "Verify twice, submit once."
          </h1>
          <p className="text-zinc-400 italic text-sm">
            Ensure your email is verified before submitting your research.
          </p>
        </div>

        <div className="text-xs text-zinc-500 uppercase tracking-widest flex gap-8">
          <span>Secure</span>
          <span>Verified</span>
          <span>Academic</span>
        </div>
      </div>

      {/* Right Side: Resend Verification Form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-95 space-y-8">
          <div className="space-y-2">
            <Button
              variant="ghost"
              asChild
              className="p-0 h-auto hover:bg-transparent text-zinc-500 hover:text-zinc-800 transition-colors"
            >
              <Link to="/">
                <ArrowLeft className="mr-2 size-3" />
                <span className="text-xs uppercase tracking-tighter">
                  Exit to Terminal
                </span>
              </Link>
            </Button>
            <h2 className="text-3xl font-serif font-medium pt-4">Resend Verification</h2>
            <p className="text-muted-foreground text-sm">
              Enter your email address to receive a new verification link.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Institutional Email
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="user@university.edu"
                className="rounded-none border-x-0 border-t-0 border-b-2 bg-transparent px-0 focus-visible:ring-0 focus-visible:border-zinc-900 transition-all placeholder:text-zinc-300 shadow-none"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-xs text-red-500 mt-1">{errors.email.message}</p>
              )}
            </div>

            <Button
              className="w-full h-12 text-sm uppercase tracking-wide font-bold"
              disabled={isPending}
            >
              {isPending ? (
                <InlineLoader className="scale-75" />
              ) : "Send Verification Email"}
            </Button>
          </form>

          <div className="pt-4 text-center">
            <p className="text-sm text-muted-foreground">
              Remember your password?{" "}
              <Link
                to="/login"
                search={{ redirect: undefined }}
                className="font-bold text-zinc-900 underline underline-offset-4 decoration-zinc-300 hover:decoration-zinc-900 transition-all"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, isAuthenticated } from "@/lib/api";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { AxiosError } from "axios";
import { ArrowLeft, CheckCircle2, Microscope } from "lucide-react";
import { InlineLoader } from "@/components/loader";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

export const Route = createFileRoute("/(auth)/register")({
  beforeLoad: () => {
    if (isAuthenticated()) {
      throw redirect({
        to: "/",
      });
    }
  },
  component: RegisterComponent,
});

const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  username: z.string().min(3, "Username must be at least 3 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type RegisterFormData = z.infer<typeof registerSchema>;

function RegisterComponent() {
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    document.title = "Register | Trackademic";
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  });

  const {
    mutate: registerUser,
    isPending,
    error,
  } = useMutation({
    mutationFn: async (data: RegisterFormData) => {
      const response = await api.post("/auth/register", data);
      return response.data;
    },
    onSuccess: () => {
      setIsSuccess(true);
    },
  });

  const onSubmit = (data: RegisterFormData) => {
    registerUser(data);
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#F9F9F8] dark:bg-zinc-950 p-8">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="flex justify-center">
            <div className="size-16 rounded-full bg-green-100 flex items-center justify-center text-green-600">
              <CheckCircle2 className="size-8" />
            </div>
          </div>
          <h2 className="text-3xl font-serif font-medium">
            Registration Initiated
          </h2>
          <p className="text-muted-foreground">
            A verification protocol has been sent to your institutional email.
            Please verify your credentials to access the system.
          </p>
          <div className="space-y-3">
            <Button asChild className="w-full">
              <Link to="/login" search={{ redirect: undefined }}>Return to Login</Link>
            </Button>
            <Button 
              variant="outline" 
              className="w-full"
              asChild
            >
              <Link to="/resend-verification">
                Resend Verification Email
              </Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-[#F9F9F8] dark:bg-zinc-950">
      {/* Left Side: Branding & Quote */}
      <div className="hidden md:flex md:w-5/12 bg-zinc-900 p-12 flex-col justify-between text-zinc-100">
        <div className="flex items-center gap-2 font-serif text-2xl tracking-tight">
          <div className="size-8 border border-zinc-700 flex items-center justify-center rounded-sm">
            <span className="text-sm italic">Σ</span>
          </div>
          <span>TrackAdemic</span>
        </div>

        <div className="max-w-md space-y-6">
          <div className="size-12 rounded-full bg-zinc-800 flex items-center justify-center mb-8">
            <Microscope className="size-6 text-zinc-400" />
          </div>
          <h1 className="text-4xl font-serif leading-tight">
            "Everything is theoretically impossible, until it is done."
          </h1>
          <p className="text-zinc-400 italic text-sm">
            Begin your contribution to the global repository of knowledge.
          </p>
        </div>

        <div className="text-[10px] text-zinc-500 uppercase tracking-[0.2em] font-bold">
          System Protocol: v2.0.4 // Registration Gate
        </div>
      </div>

      {/* Right Side: Registration Form */}
      <div className="flex-1 flex items-center justify-center p-8 overflow-y-auto">
        <div className="w-full max-w-112.5 space-y-8 py-12">
          <div className="space-y-2">
            <Button
              variant="ghost"
              asChild
              className="p-0 h-auto hover:bg-transparent text-zinc-500 hover:text-zinc-800 transition-colors"
            >
              <Link to="/login" search={{ redirect: undefined }}>
                <ArrowLeft className="mr-2 size-3" />
                <span className="text-xs uppercase tracking-tighter">
                  Return to Login
                </span>
              </Link>
            </Button>
            <h2 className="text-3xl font-serif font-medium pt-4">
              Enlist Investigator
            </h2>
            <p className="text-muted-foreground text-sm">
              Enter your academic credentials to initialize your profile.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {error && (
              <div className="p-3 text-sm text-red-500 bg-red-50 border border-red-200 rounded-md">
                {(error as AxiosError<{ message: string }>).response?.data
                  ?.message || "Registration failed"}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label
                  htmlFor="name"
                  className="text-xs font-semibold uppercase tracking-wider text-zinc-500"
                >
                  Full Name
                </Label>
                <Input
                  id="name"
                  placeholder="Dr. Jane Doe"
                  className="rounded-none border-x-0 border-t-0 border-b-2 bg-transparent px-0 focus-visible:ring-0 focus-visible:border-zinc-900 transition-all placeholder:text-zinc-300 shadow-none"
                  {...register("name")}
                />
                {errors.name && (
                  <p className="text-xs text-red-500">{errors.name.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label
                  htmlFor="username"
                  className="text-xs font-semibold uppercase tracking-wider text-zinc-500"
                >
                  Username
                </Label>
                <Input
                  id="username"
                  placeholder="jdoe_res"
                  className="rounded-none border-x-0 border-t-0 border-b-2 bg-transparent px-0 focus-visible:ring-0 focus-visible:border-zinc-900 transition-all placeholder:text-zinc-300 shadow-none"
                  {...register("username")}
                />
                {errors.username && (
                  <p className="text-xs text-red-500">
                    {errors.username.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="email"
                className="text-xs font-semibold uppercase tracking-wider text-zinc-500"
              >
                Institutional Email
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="j.doe@university.edu"
                className="rounded-none border-x-0 border-t-0 border-b-2 bg-transparent px-0 focus-visible:ring-0 focus-visible:border-zinc-900 transition-all placeholder:text-zinc-300 shadow-none"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-xs text-red-500">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="password"
                className="text-xs font-semibold uppercase tracking-wider text-zinc-500"
              >
                Cipher / Password
              </Label>
              <Input
                id="password"
                type="password"
                className="rounded-none border-x-0 border-t-0 border-b-2 bg-transparent px-0 focus-visible:ring-0 focus-visible:border-zinc-900 transition-all shadow-none"
                {...register("password")}
              />
              {errors.password && (
                <p className="text-xs text-red-500">
                  {errors.password.message}
                </p>
              )}
            </div>

            <Button
              className="w-full h-12 text-sm uppercase tracking-wide font-bold shadow-lg shadow-zinc-200"
              disabled={isPending}
            >
              {isPending ? (
                <InlineLoader className="scale-75" />
              ) : "Initialize Account"}
            </Button>
          </form>

          <div className="pt-2 text-center">
            <p className="text-sm text-muted-foreground">
              Already a member?{" "}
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

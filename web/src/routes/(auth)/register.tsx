import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Microscope } from "lucide-react";

export const Route = createFileRoute("/(auth)/register")({
  component: RegisterComponent,
});

function RegisterComponent() {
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
              <Link to="/login">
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

          <form className="space-y-6">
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
                />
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
                />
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
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="department"
                className="text-xs font-semibold uppercase tracking-wider text-zinc-500"
              >
                Academic Department
              </Label>
              <Select>
                <SelectTrigger className="rounded-none border-x-0 border-t-0 border-b-2 bg-transparent px-0 focus:ring-0 focus:border-zinc-900 shadow-none outline-none">
                  <SelectValue placeholder="Select Division" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CS">Computer Science (CS)</SelectItem>
                  <SelectItem value="IT">
                    Information Technology (IT)
                  </SelectItem>
                  <SelectItem value="AIDS">
                    Artificial Intelligence & Data Science (AIDS)
                  </SelectItem>
                </SelectContent>
              </Select>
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
              />
            </div>

            <Button className="w-full h-12 text-sm uppercase tracking-wide font-bold shadow-lg shadow-zinc-200">
              Initialize Account
            </Button>
          </form>

          <div className="pt-2 text-center">
            <p className="text-sm text-muted-foreground">
              Already a member?{" "}
              <Link
                to="/login"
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

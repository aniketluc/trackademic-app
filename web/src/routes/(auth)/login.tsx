import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/(auth)/login")({
  component: LoginComponent,
});

function LoginComponent() {
  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-[#F9F9F8] dark:bg-zinc-950">
      {/* Left Side: Editorial/Branding (Unique Researcher Identity) */}
      <div className="hidden md:flex md:w-1/2 bg-zinc-900 p-12 flex-col justify-between text-zinc-100">
        <div className="flex items-center gap-2 font-serif text-2xl tracking-tight">
          <div className="size-8 border border-zinc-700 flex items-center justify-center rounded-sm">
            <span className="text-sm italic">Σ</span>
          </div>
          <span>TrackAdemic</span>
        </div>

        <div className="max-w-md space-y-6">
          <h1 className="text-4xl font-serif leading-tight">
            "Research is to see what everybody else has seen, and to think what
            nobody else has thought."
          </h1>
          <div className="flex items-center gap-4 text-zinc-400">
            <div className="flex -space-x-2">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="size-8 rounded-full border-2 border-zinc-900 bg-zinc-700 flex items-center justify-center text-[10px]"
                >
                  Dr.{i}
                </div>
              ))}
            </div>
            <p className="text-sm italic">
              Joined by 4,000+ Principal Investigators
            </p>
          </div>
        </div>

        <div className="text-xs text-zinc-500 uppercase tracking-widest flex gap-8">
          <span>Peer Reviewed</span>
          <span>Open Access</span>
          <span>Encrypted Data</span>
        </div>
      </div>

      {/* Right Side: The Login Form */}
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
            <h2 className="text-3xl font-serif font-medium pt-4">Sign in</h2>
            <p className="text-muted-foreground text-sm">
              Access your research repository and citations.
            </p>
          </div>

          <form className="space-y-5">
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
                placeholder="user@university.edu"
                className="rounded-none border-x-0 border-t-0 border-b-2 bg-transparent px-0 focus-visible:ring-0 focus-visible:border-zinc-900 transition-all placeholder:text-zinc-300"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="password"
                  className="text-xs font-semibold uppercase tracking-wider text-zinc-500"
                >
                  Credentials
                </Label>
                <Link to="/" className="text-xs text-zinc-400 hover:underline">
                  Forgot?
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                className="rounded-none border-x-0 border-t-0 border-b-2 bg-transparent px-0 focus-visible:ring-0 focus-visible:border-zinc-900 transition-all"
              />
            </div>

            <Button className="w-full h-12 text-sm uppercase tracking-wide font-bold">
              Authenticate
            </Button>
          </form>

          <div className="pt-2 text-center">
            <p className="text-sm text-muted-foreground">
              New investigator?{" "}
              <Link
                to="/register"
                className="font-bold text-zinc-900 underline underline-offset-4 decoration-zinc-300 hover:decoration-zinc-900 transition-all"
              >
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

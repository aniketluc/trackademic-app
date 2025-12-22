import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/(auth)/register")({
  component: RegisterComponent,
});

function RegisterComponent() {
  return (
    <div className="flex flex-col items-start w-full gap-2">
      <Button variant={"link"} asChild>
        <Link to="/">
          <ArrowLeft className="size-4" />
          Go back
        </Link>
      </Button>
      Welcome to register page enter your details below
      <form action="" className="my-4 gap-2 w-full flex flex-col">
        <span>username</span>
        <Input type="text" />
        <span>name</span>
        <Input type="text" />
        <span>email</span>
        <Input type="text" />
        <span>password</span>
        <Input type="password" />
        <Button type="submit" className="mt-4">
          Login
        </Button>
      </form>
      <Link to="/login">login now</Link>
    </div>
  );
}

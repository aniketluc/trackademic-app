import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  component: HomeComponent,
  beforeLoad: async ({ context }) => {
    // const isAuthenticated = context.auth.isAuthenticated;

    //   if (!isAuthenticated) {
    //     throw redirect({ to: "/login" });
    //   } else {
    //     throw redirect({ to: "/about" });
    //   }
    console.log("hello");
  },
});

function HomeComponent() {
  return (
    <div>
      <h1>Welcome home</h1>
    </div>
  );
}

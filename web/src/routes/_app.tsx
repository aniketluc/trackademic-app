import { isAuthenticated } from "@/lib/api";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import NavHeader from "./-components/nav-header";

export const Route = createFileRoute("/_app")({
  beforeLoad: () => {
    if (!isAuthenticated()) {
      throw redirect({
        to: "/login",
      });
    }
  },
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <div>
      <NavHeader />

      <Outlet />
    </div>
  );
}

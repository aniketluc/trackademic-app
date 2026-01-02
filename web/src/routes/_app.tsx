import { createFileRoute, Outlet } from "@tanstack/react-router";
import NavHeader from "./-components/nav-header";

export const Route = createFileRoute("/_app")({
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

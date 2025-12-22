import HeaderNavigation from "@/components/header-navigation";
import type { QueryClient } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { Outlet, createRootRouteWithContext } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
  {
    component: RootComponent,
  }
);

function RootComponent() {
  return (
    <>
      <div className="flex min-h-screen flex-col">
        <HeaderNavigation />

        <main className="container mx-auto grow p-4">
          <Outlet />
        </main>

        <footer>footer</footer>
      </div>
      <TanStackRouterDevtools />
      <ReactQueryDevtools />
    </>
  );
}

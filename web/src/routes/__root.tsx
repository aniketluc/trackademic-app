import type { QueryClient } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { Outlet, createRootRouteWithContext, redirect, useNavigate } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import { isAuthenticated } from "@/lib/api";
import { useEffect } from "react";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
  {
    beforeLoad: ({ location }) => {
      const publicPaths = ["/login", "/register", "/verify-email", "/resend-verification"];
      const isPublicPath = publicPaths.some(path => location.pathname.startsWith(path));
      
      const hasToken = typeof window !== 'undefined' ? !!localStorage.getItem("token") : false;

      if (!isPublicPath && !hasToken && !isAuthenticated()) {
        throw redirect({
          to: "/login",
          search: {
            redirect: location.pathname,
          },
        });
      }
    },
    component: RootComponent,
  }
);

function RootComponent() {
  const navigate = useNavigate();
  
  useEffect(() => {
    const publicPaths = ["/login", "/register", "/verify-email", "/resend-verification"];
    const isPublicPath = publicPaths.some(path => window.location.pathname.startsWith(path));
    const hasToken = !!localStorage.getItem("token");

    if (!isPublicPath && !hasToken) {
      navigate({ 
        to: "/login", 
        search: { redirect: window.location.pathname } 
      });
    }
  }, [navigate]);

  return (
    <>
      <Outlet />
      <TanStackRouterDevtools />
      <ReactQueryDevtools />
    </>
  );
}

import type { QueryClient } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { Outlet, createRootRouteWithContext, redirect, useNavigate } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import { isAuthenticated } from "@/lib/api";
import { useEffect } from "react";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
  {
    beforeLoad: ({ location }) => {
      // Fix malformed double-slash URLs (e.g. //verify-email) which cause router mismatch
      if (typeof window !== 'undefined' && window.location.pathname.includes('//')) {
        const cleanPath = window.location.pathname.replace(/\/+/g, '/');
        throw redirect({
          to: cleanPath,
          search: location.search,
          replace: true
        });
      }

      const publicPaths = ["/login", "/register", "/verify-email", "/resend-verification"];
      // Normalize path to handle potential double slashes (e.g. //verify-email)
      const normalizedPath = location.pathname.replace(/^\/+/, '/');
      const isPublicPath = publicPaths.some(path => normalizedPath.startsWith(path));
      
      const hasToken = typeof window !== 'undefined' ? !!localStorage.getItem("token") : false;

      if (!isPublicPath && !hasToken && !isAuthenticated()) {
        throw redirect({
          to: "/login",
          search: {
            redirect: normalizedPath, // Use normalized path for redirect too
          },
        });
      }
    },
    component: RootComponent,
  }
);

function RootComponent() {
  const navigate = useNavigate();
  
  // Removed redundant useEffect auth check. 
  // Authentication protection is handled by the beforeLoad hook in the route definition.
  // This prevents race conditions where the component mounts before the router has fully validated the path.

  return (
    <>
      <Outlet />
      <TanStackRouterDevtools />
      <ReactQueryDevtools />
    </>
  );
}

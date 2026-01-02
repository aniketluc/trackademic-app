import NotFound from "@/components/not-found";
import { Loader } from "@/components/loader";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { Toaster } from "@/components/ui/toaster";
import { useEffect } from "react";
import { io } from "socket.io-client";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPendingComponent: () => (
    <div className="flex h-screen w-full items-center justify-center bg-[#F9F9F8]">
      <Loader />
    </div>
  ),
  defaultNotFoundComponent: NotFound,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

const App = () => {
  const token = localStorage.getItem('token');

  useEffect(() => {
    if (!token) return;

    const socket = io('http://localhost:5000', {
      auth: { token },
      transports: ['websocket'],
    });

    socket.on('new_notification', (data: { type: string }) => {
      // Always invalidate notifications
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.refetchQueries({ 
        queryKey: ["notifications", "unread"], 
        type: 'active' 
      });

      // Handle connection events
      if (
        data.type === 'connection_request' || 
        data.type === 'connection_accepted' || 
        data.type === 'connection_removed' ||
        data.type === 'action_fulfilled'
      ) {
        queryClient.invalidateQueries({ queryKey: ["network"] });
        queryClient.invalidateQueries({ queryKey: ["profile"] });
        
        // Force immediate refetch of active queries to ensure UI updates
        queryClient.refetchQueries({ 
          queryKey: ["network"], 
          type: 'active' 
        });
        queryClient.refetchQueries({ 
          queryKey: ["profile"], 
          type: 'active' 
        });
      }

      if (data.type === 'new_message') {
        queryClient.invalidateQueries({ queryKey: ["messages"] });
        queryClient.invalidateQueries({ queryKey: ["conversations"] });
        queryClient.refetchQueries({ 
          queryKey: ["messages", "unread", "count"], 
          type: 'active' 
        });
      }
    });

    socket.on('user_connected', () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    });

    socket.on('user_disconnected', () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    });

    socket.on('post:stats:updated', (data: { postId: string; stats: any }) => {
      // Invalidate the specific post
      queryClient.invalidateQueries({ queryKey: ["post", data.postId] });
      // Also invalidate feeds to show updated counts there
      queryClient.invalidateQueries({ queryKey: ["posts"] });
    });

    return () => {
      socket.disconnect();
    };
  }, [token]);

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster />
    </QueryClientProvider>
  );
};

export default App;

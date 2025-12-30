import NotFound from "@/components/not-found";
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
  defaultPendingComponent: () => <div>Loading...</div>,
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
      console.log('[GLOBAL SOCKET] Received notification:', data);
      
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
        data.type === 'connection_removed'
      ) {
        console.log('[GLOBAL SOCKET] Invaliding network and profile data');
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
        console.log('[GLOBAL SOCKET] Invalidating messages data');
        queryClient.invalidateQueries({ queryKey: ["messages"] });
        queryClient.refetchQueries({ 
          queryKey: ["messages", "unread", "count"], 
          type: 'active' 
        });
      }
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

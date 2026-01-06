import NotFound from "@/components/not-found";
import { Loader } from "@/components/loader";
import { useQueryClient, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { Toaster } from "@/components/ui/toaster";
import { useEffect } from "react";
import { SocketProvider, useSocket } from "@/hooks/use-socket";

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

const SocketHandler = () => {
  const { socket } = useSocket();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!socket) return;

    const handleNotification = (data: { type: string }) => {
      // Always invalidate notifications
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["notifications", "unread"] });
      // Force immediate refetch
      queryClient.refetchQueries({ queryKey: ["notifications", "unread"] });

      // Handle connection events
      if (
        data.type === 'connection_request' || 
        data.type === 'connection_accepted' || 
        data.type === 'connection_removed' ||
        data.type === 'action_fulfilled'
      ) {
        queryClient.invalidateQueries({ queryKey: ["network"] });
        queryClient.invalidateQueries({ queryKey: ["profile"] });
        
        // Force immediate refetch of queries to ensure UI updates
        queryClient.refetchQueries({ queryKey: ["network"] });
        queryClient.refetchQueries({ queryKey: ["profile"] });
      }
    };

    const handleMessage = () => {
      queryClient.invalidateQueries({ queryKey: ["messages"] });
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
      queryClient.invalidateQueries({ queryKey: ["messages", "unread", "count"] });
      // Force immediate refetch
      queryClient.refetchQueries({ queryKey: ["messages", "unread", "count"] });
    };

    const handleMessageSent = () => {
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    };

    const handleReadReceipt = (data: { conversationId: string }) => {
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
      queryClient.invalidateQueries({ queryKey: ["messages", data.conversationId] });
      queryClient.invalidateQueries({ queryKey: ["messages", "unread", "count"] });
      // Force immediate refetch
      queryClient.refetchQueries({ queryKey: ["messages", "unread", "count"] });
    };

    const handleStatsUpdate = (data: { postId: string; stats: any }) => {
      // Invalidate the specific post
      queryClient.invalidateQueries({ queryKey: ["post", data.postId] });
      // Also invalidate feeds to show updated counts there
      queryClient.invalidateQueries({ queryKey: ["posts"] });
    };

    const handleUserConnected = () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    };

    const handleUserDisconnected = () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    };

    socket.on('new_notification', handleNotification);
    socket.on('new_message', handleMessage);
    socket.on('message_sent', handleMessageSent);
    socket.on('messages_marked_read', handleReadReceipt);
    socket.on('post:stats:updated', handleStatsUpdate);
    socket.on('user_connected', handleUserConnected);
    socket.on('user_disconnected', handleUserDisconnected);

    return () => {
      socket.off('new_notification', handleNotification);
      socket.off('new_message', handleMessage);
      socket.off('message_sent', handleMessageSent);
      socket.off('messages_marked_read', handleReadReceipt);
      socket.off('post:stats:updated', handleStatsUpdate);
      socket.off('user_connected', handleUserConnected);
      socket.off('user_disconnected', handleUserDisconnected);
    };
  }, [socket, queryClient]);

  return null;
};

const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <SocketProvider>
        <SocketHandler />
        <RouterProvider router={router} />
        <Toaster />
      </SocketProvider>
    </QueryClientProvider>
  );
};

export default App;

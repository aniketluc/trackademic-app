import { createFileRoute, redirect } from '@tanstack/react-router';
import PendingPosts from '../pages/PendingPosts';

export const Route = createFileRoute('/posts/pending')({
  component: PendingPosts,
  beforeLoad: ({ context }: any) => {
    if (!context.auth.isAuthenticated) {
      throw redirect({
        to: '/login',
      });
    }
  },
});

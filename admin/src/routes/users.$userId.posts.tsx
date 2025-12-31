import { createFileRoute, redirect } from '@tanstack/react-router';
import UserPosts from '../pages/UserPosts';

export const Route = createFileRoute('/users/$userId/posts')({
  component: UserPosts,
  beforeLoad: ({ context }: any) => {
    if (!context.auth.isAuthenticated) {
      throw redirect({
        to: '/login',
      });
    }
  },
});

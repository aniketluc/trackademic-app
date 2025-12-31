import { createFileRoute, redirect } from '@tanstack/react-router';
import PostsManagement from '../pages/PostsManagement';

export const Route = createFileRoute('/posts')({
  component: PostsManagement,
  beforeLoad: ({ context }: any) => {
    if (!context.auth.isAuthenticated) {
      throw redirect({
        to: '/login',
      });
    }
  },
});

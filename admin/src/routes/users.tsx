import { createFileRoute, redirect } from '@tanstack/react-router';
import UsersManagement from '../pages/UsersManagement';

export const Route = createFileRoute('/users')({
  component: UsersManagement,
  beforeLoad: ({ context }: any) => {
    if (!context.auth.isAuthenticated) {
      throw redirect({
        to: '/login',
      });
    }
  },
});

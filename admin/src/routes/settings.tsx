import { createFileRoute, redirect } from '@tanstack/react-router';
import Settings from '../pages/Settings';

export const Route = createFileRoute('/settings')({
  component: Settings,
  beforeLoad: ({ context }: any) => {
    if (!context.auth.isAuthenticated) {
      throw redirect({
        to: '/login',
      });
    }
  },
});
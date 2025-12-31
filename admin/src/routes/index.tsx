import { createFileRoute, redirect } from '@tanstack/react-router';
import Dashboard from '../dashboard/Dashboard';

export const Route = createFileRoute('/')({
  component: Dashboard,
  beforeLoad: ({ context }: any) => {
    if (!context.auth.isAuthenticated) {
      throw redirect({
        to: '/login',
      });
    }
  },
});

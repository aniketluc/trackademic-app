import { createFileRoute, redirect } from '@tanstack/react-router';
import EventsManagement from '../pages/EventsManagement';

export const Route = createFileRoute('/events')({
  component: EventsManagement,
  beforeLoad: ({ context }: any) => {
    if (!context.auth.isAuthenticated) {
      throw redirect({
        to: '/login',
      });
    }
  },
});

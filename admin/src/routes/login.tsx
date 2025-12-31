import { createFileRoute, redirect } from '@tanstack/react-router';
import SignIn from '../sign-in/SignIn';

export const Route = createFileRoute('/login')({
  component: SignIn,
  beforeLoad: ({ context }: any) => {
    if (context.auth.isAuthenticated) {
      throw redirect({
        to: '/',
      });
    }
  },
});

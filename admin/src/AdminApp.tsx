import { useState, useEffect } from 'react';
import { RouterProvider } from '@tanstack/react-router';
import { useAppSelector, useAppDispatch } from './store/hooks';
import { setUser, logout } from './store/authSlice';
import api from './lib/api';
import { router } from './router';

export function AdminApp() {
  const auth = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('admin_token');
      if (token && !auth.user) {
        try {
          const response = await api.get('/api/auth/me');
          const user = response.data;
          if (user.role === 'admin') {
            dispatch(setUser(user));
          } else {
            dispatch(logout());
          }
        } catch (error) {
          console.error('Failed to fetch user:', error);
          dispatch(logout());
        }
      }
      setIsLoading(false);
    };

    initAuth();
  }, [dispatch, auth.user]);

  if (isLoading) {
    return null; // Or a loading spinner
  }

  return (
    <RouterProvider
      router={router}
      context={{
        auth,
      }}
    />
  );
}

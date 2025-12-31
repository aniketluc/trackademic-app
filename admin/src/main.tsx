import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider, createRouter } from '@tanstack/react-router';
import { store } from './store';
import { useAppSelector, useAppDispatch } from './store/hooks';
import { setUser, logout } from './store/authSlice';
import api from './lib/api';
import './index.css';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';

// Import the generated route tree
import { routeTree } from './routeTree.gen';

const queryClient = new QueryClient();

// Create a new router instance
const router = createRouter({
  routeTree,
  context: {
    auth: undefined!,
    queryClient,
  },
});

// Register the router instance for type safety
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

function App() {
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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Provider store={store}>
        <QueryClientProvider client={queryClient}>
          <App />
        </QueryClientProvider>
      </Provider>
    </LocalizationProvider>
  </StrictMode>
);

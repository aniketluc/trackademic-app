import MainGrid from './components/MainGrid';
import DashboardLayout from './DashboardLayout';
import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';
import { useEffect } from 'react';

export default function Dashboard() {
  useEffect(() => {
    document.title = "Dashboard | Admin | Trackademic";
  }, []);

  const { data: stats } = useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: async () => {
      const response = await api.get('/api/admin/stats');
      return response.data;
    },
  });

  return (
    <DashboardLayout>
      <MainGrid stats={stats} />
    </DashboardLayout>
  );
}
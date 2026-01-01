import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Copyright from '../internals/components/Copyright';
import ChartUserByCountry from './ChartUserByCountry';
import PageViewsBarChart from './PageViewsBarChart';
import SessionsChart from './SessionsChart';
import StatCard, { type StatCardProps } from './StatCard';
import Stack from '@mui/material/Stack';
import { useNavigate } from '@tanstack/react-router';
import { Card, CardContent, Avatar } from '@mui/material';
import { useTheme, alpha } from '@mui/material/styles';
import PsychologyIcon from '@mui/icons-material/Psychology';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import * as React from 'react';
import { DataGrid, type GridColDef } from '@mui/x-data-grid';
import Button from '@mui/material/Button';

import api from '../../lib/api';

export default function MainGrid({ stats }: { stats?: any }) {
  const theme = useTheme();
  const navigate = useNavigate();
  
  const activityPosts = stats?.activity?.map((a: any) => a.posts) || [];
  const activityUsers = stats?.activity?.map((a: any) => a.users) || [];

  const statCards: StatCardProps[] = [
    {
      title: 'Total Users',
      value: stats?.users?.toLocaleString() || '0',
      interval: 'Platform Growth',
      trend: 'up',
      data: activityUsers.length > 0 ? activityUsers : [2, 5, 3, 8, 4, 10, 12],
    },
    {
      title: 'Published Posts',
      value: stats?.posts?.toLocaleString() || '0',
      interval: 'Content Volume',
      trend: 'up',
      data: activityPosts.length > 0 ? activityPosts : [10, 15, 8, 20, 12, 25, 30],
    },
    {
      title: 'Pending Verification',
      value: stats?.pendingPosts?.toLocaleString() || '0',
      interval: 'Action Required',
      trend: stats?.pendingPosts > 10 ? 'down' : 'neutral',
      data: [5, 8, 4, 12, 10, 6, 8],
    },
  ];

  const userColumns: GridColDef[] = [
    { 
      field: 'user', 
      headerName: 'New Member', 
      flex: 1,
      renderCell: (params) => (
        <Stack direction="row" spacing={1} alignItems="center" sx={{ height: '100%' }}>
          <Avatar 
            src={params.row.image || undefined} 
            sx={{ width: 24, height: 24, fontSize: '0.75rem', bgcolor: 'primary.main' }}
          >
            {params.row.name?.[0]}
          </Avatar>
          <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.8rem' }}>
            {params.row.name}
          </Typography>
        </Stack>
      )
    },
    { 
      field: 'email', 
      headerName: 'Email', 
      flex: 1,
      renderCell: (params) => (
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>
            {params.value}
        </Typography>
      )
    },
    { 
      field: 'createdAt', 
      headerName: 'Joined', 
      width: 100,
      renderCell: (params) => (
        <Typography variant="caption" color="text.secondary">
            {new Date(params.value).toLocaleDateString()}
        </Typography>
      )
    },
  ];

  const handleExport = async () => {
    try {
      const response = await api.get('/api/admin/export', {
          responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'trackademic_admin_export.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error("Export failed", error);
      alert("Failed to export data");
    }
  };

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Box>
            <Typography variant="h5" sx={{ fontWeight: 800, letterSpacing: '-0.5px' }}>Dashboard</Typography>
            <Typography variant="caption" color="text.secondary">Platform health overview</Typography>
        </Box>
        <Button 
            variant="outlined" 
            size="small" 
            startIcon={<TrendingUpIcon />}
            onClick={handleExport}
            sx={{ borderRadius: 1.5, fontWeight: 700, textTransform: 'none', fontSize: '0.75rem' }}
        >
            Export Data
        </Button>
      </Stack>

      <Grid container spacing={2} columns={12} sx={{ mb: 3 }}>
        {statCards.map((card, index) => (
          <Grid key={index} size={{ xs: 12, sm: 6, lg: 4 }}>
            <StatCard {...card} />
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2} columns={12} sx={{ mb: 3 }}>
        {/* Recent Activity Table */}
        <Grid size={{ xs: 12, lg: 7 }}>
          <Box sx={{ mb: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Recent Activity</Typography>
            <Button 
                size="small" 
                variant="text" 
                onClick={() => navigate({ to: '/users' })}
                sx={{ fontWeight: 700, textTransform: 'none', fontSize: '0.7rem' }}
            >
                View Users
            </Button>
          </Box>
          
          <Card variant="outlined" sx={{ p: '0 !important', height: 320, overflow: 'hidden' }}>
            <CardContent sx={{ p: '0 !important', height: '100%' }}>
              <Box sx={{ 
                height: '100%', 
                width: '100%',
                '& .MuiDataGrid-columnHeaders': {
                  backgroundColor: alpha(theme.palette.background.paper, 0.5),
                  borderBottom: `1px solid ${theme.palette.divider}`,
                  minHeight: '40px !important',
                  maxHeight: '40px !important',
                  lineHeight: '40px !important',
                },
                '& .MuiDataGrid-columnHeader': {
                    px: 2,
                },
                '& .MuiDataGrid-columnHeaderTitle': {
                    fontSize: '0.7rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    color: 'text.secondary',
                    letterSpacing: '0.5px'
                },
                '& .MuiDataGrid-row:hover': {
                  backgroundColor: alpha(theme.palette.action.hover, 0.3),
                },
                '& .MuiDataGrid-cell': {
                  borderBottom: `1px solid ${alpha(theme.palette.divider, 0.5)}`,
                  px: 2,
                },
              }}>
                <DataGrid
                  rows={stats?.recentUsers || []}
                  columns={userColumns}
                  hideFooter
                  disableRowSelectionOnClick
                  rowHeight={48}
                  columnHeaderHeight={40}
                  sx={{ 
                    border: 'none',
                    '& .MuiDataGrid-main': { width: '100%' },
                    '& .MuiDataGrid-virtualScroller': { overflowX: 'hidden' }
                  }}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* AI Platform Insights */}
        <Grid size={{ xs: 12, lg: 5 }}>
          <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>AI Platform Insights</Typography>
          <Card variant="outlined" sx={{ 
            p: '0 !important',
            height: 320, 
            bgcolor: alpha(theme.palette.primary.main, 0.02),
            border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
            position: 'relative',
            overflow: 'hidden'
          }}>
            <Box sx={{ 
                position: 'absolute', 
                top: -50, right: -50, 
                width: 200, height: 200, 
                bgcolor: alpha(theme.palette.primary.main, 0.05),
                borderRadius: '50%',
                filter: 'blur(60px)'
            }} />
            <CardContent sx={{ 
                p: 1.5, 
                position: 'relative', 
                height: '100%', 
                overflowY: 'auto',
                '&::-webkit-scrollbar': { width: '4px' },
                '&::-webkit-scrollbar-thumb': { 
                    bgcolor: alpha(theme.palette.primary.main, 0.1),
                    borderRadius: 2
                }
            }}>
                <Stack spacing={1.5}>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                        <Box sx={{ p: 0.75, borderRadius: 1, bgcolor: 'primary.main', color: 'white', display: 'flex' }}>
                            <PsychologyIcon fontSize="small" />
                        </Box>
                        <Box>
                            <Typography variant="subtitle2" fontWeight={700}>System Intelligence</Typography>
                            <Typography variant="caption" color="text.secondary">Real-time analysis</Typography>
                        </Box>
                    </Stack>

                    <Box sx={{ p: 1.5, bgcolor: 'background.paper', borderRadius: 1.5, border: `1px solid ${theme.palette.divider}` }}>
                        <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" gutterBottom sx={{ fontSize: '0.65rem' }}>STATUS SUMMARY</Typography>
                        <Typography variant="body2" color="text.primary" sx={{ lineHeight: 1.4, fontSize: '0.75rem' }}>
                            {stats?.platformInsights?.summary || "Analyzing platform patterns... Monitoring user engagement."}
                        </Typography>
                    </Box>

                    <Grid container spacing={1.5}>
                        <Grid size={{ xs: 6 }}>
                            <Box sx={{ p: 1, borderRadius: 1.5, bgcolor: alpha(theme.palette.success.main, 0.05), border: `1px solid ${alpha(theme.palette.success.main, 0.1)}` }}>
                                <Typography variant="caption" color="success.main" fontWeight={800} sx={{ fontSize: '0.6rem' }}>SENTIMENT</Typography>
                                <Typography variant="body2" fontWeight={700} sx={{ fontSize: '0.7rem' }}>{stats?.platformInsights?.sentiment || "Positive"}</Typography>
                            </Box>
                        </Grid>
                        <Grid size={{ xs: 6 }}>
                            <Box sx={{ p: 1, borderRadius: 1.5, bgcolor: alpha(theme.palette.secondary.main, 0.05), border: `1px solid ${alpha(theme.palette.secondary.main, 0.1)}` }}>
                                <Typography variant="caption" color="secondary.main" fontWeight={800} sx={{ fontSize: '0.6rem' }}>TOP CATEGORY</Typography>
                                <Typography variant="body2" fontWeight={700} sx={{ fontSize: '0.7rem' }}>{stats?.platformInsights?.topCategory || "Research"}</Typography>
                            </Box>
                        </Grid>
                    </Grid>

                    <Box>
                        <Typography variant="caption" color="text.disabled" fontWeight={800} sx={{ display: 'block', mb: 0.5, fontSize: '0.6rem' }}>AI RECOMMENDATION</Typography>
                        <Typography variant="caption" sx={{ fontStyle: 'italic', color: 'text.secondary', lineHeight: 1.3, fontSize: '0.7rem' }}>
                            "{stats?.platformInsights?.recommendation || "Maintain current verification standards."}"
                        </Typography>
                    </Box>
                </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>Platform Performance</Typography>
      <Grid container spacing={2} columns={12} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, md: 4 }}>
          <SessionsChart data={{
            total: stats?.posts || 0,
            trend: '+12%',
            dailyData: stats?.activity?.map((a: any) => ({
                date: a.date,
                direct: a.posts,
                referral: Math.round(a.posts * 0.4),
                organic: Math.round(a.posts * 0.6)
            })) || []
          }} />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <PageViewsBarChart data={{
            total: stats?.users?.toString() || '0',
            trend: '+5%',
            monthlyData: stats?.activity?.slice(-6).map((a: any) => ({
                month: a.date.split('-')[2],
                views: a.users * 10,
                downloads: a.users * 2,
                conversions: a.users
            })) || []
          }} />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <ChartUserByCountry data={stats?.postTypes} />
        </Grid>
      </Grid>

      <Copyright sx={{ my: 4 }} />
    </Box>
  );
}
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { DataGrid, type GridColDef } from '@mui/x-data-grid';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import api from '../lib/api';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import DeleteIcon from '@mui/icons-material/Delete';
import Tooltip from '@mui/material/Tooltip';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import DashboardLayout from '../dashboard/DashboardLayout';
import { useParams } from '@tanstack/react-router';
import { useTheme, alpha } from '@mui/material/styles';
import { Card, CardContent, Stack } from '@mui/material';

interface Post {
  id: number;
  title: string;
  type: string;
  verificationStatus: string;
  isDeleted: boolean;
  createdAt: string;
  verifiedAt: string | null;
  author: {
    id: number;
    username: string;
    name: string;
  };
}

const statusColors: Record<string, any> = {
  verified: 'success',
  pending: 'warning',
  rejected: 'error',
};

export default function UserPosts() {
  const theme = useTheme();
  const { userId } = useParams({ from: '/users/$userId/posts' });
  const queryClient = useQueryClient();
  const [snackbar, setSnackbar] = React.useState<{ children: string; severity: 'success' | 'error' } | null>(null);

  const handleCloseSnackbar = () => setSnackbar(null);
  
  const { data: posts, isLoading } = useQuery<Post[]>({
    queryKey: ['admin', 'users', userId, 'posts'],
    queryFn: async () => {
      const response = await api.get(`/api/admin/users/${userId}/posts`);
      return response.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (postId: number) => {
      await api.delete(`/api/admin/posts/${postId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users', userId, 'posts'] });
      setSnackbar({ children: 'Post deleted successfully', severity: 'success' });
    },
  });

  const columns: GridColDef<Post>[] = [
    { 
      field: 'serialNo', 
      headerName: 'Sr No', 
      width: 70,
      renderCell: (params) => params.api.getAllRowIds().indexOf(params.id) + 1
    },
    { field: 'title', headerName: 'Title', flex: 1.5, minWidth: 250 },
    { 
      field: 'type', 
      headerName: 'Type', 
      width: 120,
      renderCell: (params) => (
        <Chip label={params.value} size="small" variant="outlined" />
      )
    },
    {
      field: 'verificationStatus',
      headerName: 'Status',
      width: 150,
      renderCell: (params) => (
        <Chip 
          label={params.value} 
          size="small" 
          color={statusColors[params.value]} 
          sx={{ fontWeight: 500 }} 
        />
      ),
    },
    {
      field: 'createdAt',
      headerName: 'Created At',
      width: 180,
      valueGetter: (value) => new Date(value).toLocaleString(),
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 80,
      sortable: false,
      renderCell: (params) => (
        <Stack direction="row" alignItems="center" sx={{ height: '100%' }}>
          <Tooltip title="Delete Post">
            <IconButton 
              size="small" 
              color="error" 
              onClick={() => {
                if (window.confirm('Are you sure you want to delete this post?')) {
                  deleteMutation.mutate(params.row.id);
                }
              }}
              disabled={deleteMutation.isPending}
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      ),
    },
  ];

  const userName = posts?.[0]?.author?.name || 'User';

  return (
    <DashboardLayout>
      <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
        <Box sx={{ mb: 3 }}>
          <Typography component="h2" variant="h4" sx={{ mb: 1, fontWeight: 600 }}>
            Posts by {userName}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Viewing all active posts for this user.
          </Typography>
        </Box>
        
        <Card variant="outlined" sx={{ borderRadius: 2, overflow: 'hidden' }}>
          <CardContent sx={{ p: 0 }}>
            <Box sx={{ 
              height: 700, 
              width: '100%',
              '& .MuiDataGrid-columnHeaders': {
                backgroundColor: theme.palette.background.paper,
                borderBottom: `1px solid ${theme.palette.divider}`,
              },
              '& .MuiDataGrid-row': {
                borderBottom: `1px solid ${alpha(theme.palette.divider, 0.5)}`,
                '&:hover': {
                  backgroundColor: alpha(theme.palette.action.hover, 0.3),
                },
              },
            }}>
              <DataGrid<Post>
                rows={posts || []}
                columns={columns}
                loading={isLoading}
                pageSizeOptions={[10, 25, 50]}
                initialState={{
                  pagination: { paginationModel: { pageSize: 10 } },
                }}
                disableRowSelectionOnClick
                rowHeight={60}
                sx={{
                  border: 'none',
                  '.MuiDataGrid-footerContainer': {
                    borderTop: `1px solid ${theme.palette.divider}`,
                    backgroundColor: theme.palette.background.paper,
                  }
                }}
              />
            </Box>
          </CardContent>
        </Card>
      </Box>
      {snackbar && (
        <Snackbar
          open
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
          onClose={handleCloseSnackbar}
          autoHideDuration={6000}
        >
          <Alert {...snackbar} onClose={handleCloseSnackbar} sx={{ width: '100%' }} />
        </Snackbar>
      )}
    </DashboardLayout>
  );
}
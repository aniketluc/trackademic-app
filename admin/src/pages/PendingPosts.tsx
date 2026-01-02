import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { DataGrid, type GridColDef } from '@mui/x-data-grid';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import Button from '@mui/material/Button';
import api from '../lib/api';
import DashboardLayout from '../dashboard/DashboardLayout';
import ScienceIcon from '@mui/icons-material/Science';
import ReviewDialog from '../dashboard/components/ReviewDialog';
import { Card, CardContent, Stack } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';

interface PendingPost {
  id: number;
  title: string;
  type: string;
  createdAt: string;
  author: {
    id: number;
    username: string;
    email: string;
  };
}

export default function PendingPosts() {
  const theme = useTheme();

  React.useEffect(() => {
    document.title = "Pending Posts | Admin | Trackademic";
  }, []);

  const queryClient = useQueryClient();
  const [reviewPostId, setReviewPostId] = React.useState<number | null>(null);
  const [paginationModel, setPaginationModel] = React.useState({
    page: 0,
    pageSize: 10,
  });
  
  const { data, isLoading } = useQuery<{ data: PendingPost[], total: number }>({
    queryKey: ['admin', 'posts', 'pending', paginationModel.page, paginationModel.pageSize],
    queryFn: async () => {
      const response = await api.get(`/api/admin/posts-pending-only?page=${paginationModel.page + 1}&limit=${paginationModel.pageSize}`);
      return response.data;
    },
  });

  const approveMutation = useMutation({
    mutationFn: async (postId: number) => {
      await api.post(`/api/admin/posts/${postId}/approve`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'posts', 'pending'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'posts'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ postId, reason }: { postId: number; reason?: string }) => {
      await api.post(`/api/admin/posts/${postId}/reject`, { reason });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'posts', 'pending'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'posts'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
    },
  });

  const columns: GridColDef<PendingPost>[] = [
    { 
      field: 'serialNo', 
      headerName: 'Sr No', 
      width: 70,
      renderCell: (params) => (paginationModel.page * paginationModel.pageSize) + params.api.getAllRowIds().indexOf(params.id) + 1
    },
    // ... (rest of columns)
    { field: 'title', headerName: 'Title', flex: 1.5, minWidth: 250 },
    { 
      field: 'type', 
      headerName: 'Type', 
      width: 120,
    },
    {
      field: 'author',
      headerName: 'Author',
      flex: 1,
      minWidth: 150,
      valueGetter: (_, row) => row.author?.username || 'Unknown',
    },
    {
      field: 'createdAt',
      headerName: 'Created At',
      width: 180,
      valueGetter: (value) => new Date(value).toLocaleString(),
    },
    {
      field: 'actions',
      headerName: 'Verification',
      width: 150,
      sortable: false,
      renderCell: (params) => (
        <Stack direction="row" alignItems="center" sx={{ height: '100%' }}>
          <Button
              variant="contained"
              color="primary"
              size="small"
              startIcon={<ScienceIcon />}
              onClick={() => setReviewPostId(params.row.id)}
              sx={{ 
                borderRadius: 2,
                textTransform: 'none',
                fontWeight: 600,
                boxShadow: 'none',
                '&:hover': {
                  boxShadow: 'none',
                  bgcolor: 'primary.dark',
                }
              }}
          >
              Review
          </Button>
        </Stack>
      ),
    },
  ];

  return (
    <DashboardLayout>
      <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
        <Box sx={{ mb: 3 }}>
          <Typography component="h2" variant="h4" sx={{ mb: 1, fontWeight: 600 }}>
            Pending Posts Approval
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Review and verify posts before they become public.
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
              <DataGrid<PendingPost>
                rows={data?.data || []}
                rowCount={data?.total || 0}
                loading={isLoading}
                pageSizeOptions={[10, 25, 50]}
                paginationModel={paginationModel}
                paginationMode="server"
                onPaginationModelChange={setPaginationModel}
                columns={columns}
                disableRowSelectionOnClick
                rowHeight={60}
                slotProps={{
                  pagination: {
                    labelDisplayedRows: ({ from, to, count }: { from: number; to: number; count: number }) => {
                      if (count <= paginationModel.pageSize) {
                        return `${count} pending posts`;
                      }
                      return `${from}–${to} of ${count} pending posts`;
                    },
                  },
                }}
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

      <ReviewDialog 
        postId={reviewPostId} 
        open={!!reviewPostId} 
        onClose={() => setReviewPostId(null)}
        onApprove={(id) => approveMutation.mutate(id)}
        onReject={(id, reason) => rejectMutation.mutate({ postId: id, reason })}
      />
    </DashboardLayout>
  );
}
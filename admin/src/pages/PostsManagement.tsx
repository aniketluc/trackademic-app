import { alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { DataGrid, type GridColDef, type GridRowModel } from '@mui/x-data-grid';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import api from '../lib/api';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import DeleteIcon from '@mui/icons-material/Delete';
import Tooltip from '@mui/material/Tooltip';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import MenuItem from '@mui/material/MenuItem';
import Select, { type SelectChangeEvent } from '@mui/material/Select';
import ScienceIcon from '@mui/icons-material/Science';
import DashboardLayout from '../dashboard/DashboardLayout';
import ReviewDialog from '../dashboard/components/ReviewDialog';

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

export default function PostsManagement() {
  const queryClient = useQueryClient();
  const [snackbar, setSnackbar] = React.useState<{ children: string; severity: 'success' | 'error' } | null>(null);
  const [analysisPostId, setAnalysisPostId] = React.useState<number | null>(null);

  const handleCloseSnackbar = () => setSnackbar(null);
  
  const { data: posts, isLoading } = useQuery<Post[]>({
    queryKey: ['admin', 'posts'],
    queryFn: async () => {
      const response = await api.get('/api/admin/posts');
      return response.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (postId: number) => {
      await api.delete(`/api/admin/posts/${postId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'posts'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
      setSnackbar({ children: 'Post deleted successfully', severity: 'success' });
    },
  });

  const processRowUpdate = React.useCallback(
    async (newRow: GridRowModel<Post>, oldRow: GridRowModel<Post>) => {
      try {
        if (newRow.verificationStatus !== oldRow.verificationStatus) {
          if (newRow.verificationStatus === 'verified') {
            await api.post(`/api/admin/posts/${newRow.id}/approve`);
          } else if (newRow.verificationStatus === 'rejected') {
            await api.post(`/api/admin/posts/${newRow.id}/reject`, { reason: 'Status changed by admin' });
          }
        }
        setSnackbar({ children: 'Post updated successfully', severity: 'success' });
        queryClient.invalidateQueries({ queryKey: ['admin', 'posts'] });
        queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
        return newRow;
      } catch (error: any) {
        setSnackbar({ children: error.response?.data?.message || 'Failed to update post', severity: 'error' });
        return oldRow;
      }
    },
    [queryClient],
  );

  const columns: GridColDef<Post>[] = [
    { 
      field: 'serialNo', 
      headerName: 'Sr No', 
      width: 70,
      align: 'center',
      headerAlign: 'center',
      renderCell: (params) => (
        <Box sx={{ display: 'flex', alignItems: 'center', height: '100%', justifyContent: 'center' }}>
            {params.api.getAllRowIds().indexOf(params.id) + 1}
        </Box>
      )
    },
    { field: 'title', headerName: 'Title', flex: 1.5, minWidth: 250 },
    { 
      field: 'type', 
      headerName: 'Type', 
      width: 120,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
            <Chip label={params.value} size="small" variant="outlined" />
        </Box>
      )
    },
    {
      field: 'author',
      headerName: 'Author',
      flex: 1,
      minWidth: 150,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
            <Typography variant="body2">{params.row.author?.name || 'Unknown'}</Typography>
        </Box>
      )
    },
    {
      field: 'verificationStatus',
      headerName: 'Status',
      width: 150,
      editable: true,
      type: 'singleSelect',
      valueOptions: ['pending', 'verified', 'rejected'],
      renderCell: (params) => (
        <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
            <Chip 
            label={params.value} 
            size="small" 
            color={statusColors[params.value]} 
            sx={{ fontWeight: 500, cursor: 'pointer' }} 
            />
        </Box>
      ),
      renderEditCell: (params) => (
        <Select
          value={params.value}
          fullWidth
          size="small"
          defaultOpen
          onChange={(event: SelectChangeEvent) => {
            params.api.setEditCellValue({ id: params.id, field: params.field, value: event.target.value });
            params.api.stopCellEditMode({ id: params.id, field: params.field });
          }}
          sx={{ height: '100%' }}
        >
          {['pending', 'verified', 'rejected'].map((status) => (
            <MenuItem 
              key={status} 
              value={status} 
              disabled={status === 'pending' || status === params.row.verificationStatus}
            >
              <Chip label={status} size="small" color={statusColors[status]} />
            </MenuItem>
          ))}
        </Select>
      )
    },
    {
      field: 'verifiedAt',
      headerName: 'Action Date',
      width: 180,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
            <Typography variant="body2">
                {params.value ? new Date(params.value as string).toLocaleString() : 'N/A'}
            </Typography>
        </Box>
      )
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 120,
      sortable: false,
      align: 'center',
      headerAlign: 'center',
      renderCell: (params) => (
        <Stack direction="row" spacing={1} alignItems="center" justifyContent="center" sx={{ height: '100%' }}>
          <Tooltip title="View Analysis">
            <IconButton size="small" color="primary" onClick={() => setAnalysisPostId(params.row.id)}>
              <ScienceIcon fontSize="small" />
            </IconButton>
          </Tooltip>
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

  return (
    <DashboardLayout>
      <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
        <Typography component="h2" variant="h4" sx={{ mb: 1, fontWeight: 600 }}>
          All Posts Management
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Double-click Status to update. Click <ScienceIcon sx={{ fontSize: '1rem', verticalAlign: 'middle' }} /> to view validation summary.
        </Typography>
        <Box sx={{ 
          height: 700, 
          width: '100%',
          '& .MuiDataGrid-cell--editable': {
            cursor: 'pointer',
            '&:hover': {
              backgroundColor: (theme) => alpha(theme.palette.primary.main, 0.04),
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
            processRowUpdate={processRowUpdate}
            onProcessRowUpdateError={(error) => {
              setSnackbar({ children: error.message, severity: 'error' });
            }}
            disableRowSelectionOnClick
            rowHeight={60}
          />
        </Box>
      </Box>
      <ReviewDialog 
        postId={analysisPostId} 
        open={!!analysisPostId} 
        onClose={() => setAnalysisPostId(null)} 
      />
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
import { alpha, useTheme } from '@mui/material/styles';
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
import { Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, TextField, Button } from '@mui/material';

interface PendingPost {
  id: string;
  title: string;
  type: string;
  visibility: 'public' | 'private';
  verificationStatus: string;
  isDeleted: boolean;
  createdAt: string;
  author: {
    id: string;
    username: string;
    name: string;
    email: string;
  };
  files?: Array<{ fileUrl: string; fileType: string }>;
}

const statusColors: Record<string, any> = {
  verified: 'success',
  pending: 'warning',
  rejected: 'error',
};

const visibilityColors: Record<string, any> = {
  public: 'primary',
  private: 'default',
};

export default function PendingPosts() {
  const theme = useTheme();

  React.useEffect(() => {
    document.title = "Pending Posts | Admin | Trackademic";
  }, []);

  const queryClient = useQueryClient();
  const [snackbar, setSnackbar] = React.useState<{ children: string; severity: 'success' | 'error' } | null>(null);
  const [analysisPostId, setAnalysisPostId] = React.useState<string | null>(null);
  const [paginationModel, setPaginationModel] = React.useState({
    page: 0,
    pageSize: 10,
  });
  
  // Rejection Dialog State
  const [rejectDialogOpen, setRejectDialogOpen] = React.useState(false);
  const [rejectPostId, setRejectPostId] = React.useState<string | null>(null);
  const [rejectReason, setRejectReason] = React.useState("");

  const handleCloseSnackbar = () => setSnackbar(null);

  const approveMutation = useMutation({
    mutationFn: async (postId: string) => {
      await api.post(`/api/admin/posts/${postId}/approve`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'posts', 'pending'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'posts'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
      setSnackbar({ children: 'Post approved successfully', severity: 'success' });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ postId, reason }: { postId: string; reason?: string }) => {
      await api.post(`/api/admin/posts/${postId}/reject`, { reason });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'posts', 'pending'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'posts'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
      setSnackbar({ children: 'Post rejected successfully', severity: 'success' });
      handleCloseRejectDialog();
    },
  });
  
  const { data, isLoading } = useQuery<{ data: PendingPost[], total: number }>({
    queryKey: ['admin', 'posts', 'pending', paginationModel.page, paginationModel.pageSize],
    queryFn: async () => {
      const response = await api.get(`/api/admin/posts-pending-only?page=${paginationModel.page + 1}&limit=${paginationModel.pageSize}`);
      return response.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (postId: string) => {
      await api.delete(`/api/admin/posts/${postId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'posts', 'pending'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'posts'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
      setSnackbar({ children: 'Post deleted successfully', severity: 'success' });
    },
  });

  const handleCloseRejectDialog = () => {
    setRejectDialogOpen(false);
    setRejectPostId(null);
    setRejectReason("");
  };

  const handleConfirmReject = () => {
    if (rejectPostId) {
      rejectMutation.mutate({ postId: rejectPostId, reason: rejectReason });
    }
  };

  const processRowUpdate = React.useCallback(
    async (newRow: GridRowModel<PendingPost>, oldRow: GridRowModel<PendingPost>) => {
      try {
        if (newRow.visibility !== oldRow.visibility) {
          await api.patch(`/api/admin/posts/${newRow.id}/visibility`, { visibility: newRow.visibility });
          setSnackbar({ children: 'Post visibility updated', severity: 'success' });
          queryClient.invalidateQueries({ queryKey: ['admin', 'posts', 'pending'] });
          return newRow;
        }

        if (newRow.verificationStatus !== oldRow.verificationStatus) {
          if (newRow.verificationStatus === 'verified') {
            await api.post(`/api/admin/posts/${newRow.id}/approve`);
            setSnackbar({ children: 'Post approved successfully', severity: 'success' });
            queryClient.invalidateQueries({ queryKey: ['admin', 'posts', 'pending'] });
            queryClient.invalidateQueries({ queryKey: ['admin', 'posts'] });
            queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
            return newRow;
          } else if (newRow.verificationStatus === 'rejected') {
            setRejectPostId(newRow.id);
            setRejectDialogOpen(true);
            return oldRow;
          }
        }
        return newRow;
      } catch (error: any) {
        setSnackbar({ children: error.response?.data?.message || 'Failed to update post', severity: 'error' });
        return oldRow;
      }
    },
    [queryClient],
  );

  const columns: GridColDef<PendingPost>[] = [
    { 
      field: 'serialNo', 
      headerName: 'Sr No', 
      width: 70,
      align: 'center',
      headerAlign: 'center',
      renderCell: (params) => (paginationModel.page * paginationModel.pageSize) + params.api.getAllRowIds().indexOf(params.id) + 1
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
            <Typography variant="body2">{params.row.author?.name || params.row.author?.username || 'Unknown'}</Typography>
        </Box>
      )
    },
    {
      field: 'files',
      headerName: 'Files',
      width: 100,
      sortable: false,
      renderCell: (params) => {
          const files = params.row.files;
          if (!files || files.length === 0) return <Typography variant="caption" color="text.secondary">None</Typography>;
          
          return (
             <Box sx={{ display: 'flex', alignItems: 'center', height: '100%', gap: 0.5 }}>
                {files.map((f, i) => (
                    <IconButton 
                        key={i} 
                        size="small" 
                        component="a" 
                        href={f.fileUrl} 
                        target="_blank"
                        color="primary"
                        sx={{ p: 0.5 }}
                        title={`View ${f.fileType.toUpperCase()}`}
                    >
                        {f.fileType === 'pdf' ? <Typography variant="caption" fontWeight={700} sx={{border: '1px solid', px: 0.5, borderRadius: 0.5}}>PDF</Typography> : 
                         f.fileType === 'image' ? <Typography variant="caption" fontWeight={700} sx={{border: '1px solid', px: 0.5, borderRadius: 0.5}}>IMG</Typography> : 
                         <Typography variant="caption" fontWeight={700} sx={{border: '1px solid', px: 0.5, borderRadius: 0.5}}>DOC</Typography>}
                    </IconButton>
                ))}
             </Box>
          );
      }
    },
    {
      field: 'visibility',
      headerName: 'Visibility',
      width: 120,
      editable: true,
      type: 'singleSelect',
      valueOptions: ['public', 'private'],
      renderCell: (params) => (
        <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
            <Chip 
              label={params.value} 
              size="small" 
              color={visibilityColors[params.value]} 
              variant={params.value === 'private' ? 'outlined' : 'filled'}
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
          {['public', 'private'].map((option) => (
            <MenuItem key={option} value={option}>
              {option.toUpperCase()}
            </MenuItem>
          ))}
        </Select>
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
      field: 'createdAt',
      headerName: 'Created At',
      width: 180,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
            <Typography variant="body2">
                {new Date(params.value as string).toLocaleString()}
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
          <Tooltip title="Review & Analyze">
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
        <Box sx={{ mb: 3 }}>
          <Typography component="h2" variant="h4" sx={{ mb: 1, fontWeight: 600 }}>
            Pending Posts Approval
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Review and verify posts before they become public. Double-click Status to approve.
          </Typography>
        </Box>

        <Box sx={{ 
          height: 700, 
          width: '100%',
          '& .MuiDataGrid-cell--editable': {
            cursor: 'pointer',
            '&:hover': {
              backgroundColor: alpha(theme.palette.primary.main, 0.04),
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
            processRowUpdate={processRowUpdate}
            onProcessRowUpdateError={(error) => {
              setSnackbar({ children: error.message, severity: 'error' });
            }}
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
              '& .MuiDataGrid-cell--editable': {
                cursor: 'pointer',
                '&:hover': {
                  backgroundColor: alpha(theme.palette.primary.main, 0.04),
                },
              },
            }}
          />
        </Box>
      </Box>

      <ReviewDialog 
        postId={analysisPostId} 
        open={!!analysisPostId} 
        onClose={() => setAnalysisPostId(null)}
        onApprove={(id) => approveMutation.mutate(id)}
        onReject={(id, reason) => rejectMutation.mutate({ postId: id, reason })}
      />

      <Dialog 
        open={rejectDialogOpen} 
        onClose={handleCloseRejectDialog} 
        maxWidth="sm" 
        fullWidth
        PaperProps={{
          variant: "outlined",
          sx: {
            borderRadius: 2,
            backgroundImage: "none",
          },
        }}
      >
        <DialogTitle sx={{ borderBottom: 1, borderColor: 'divider', fontWeight: 600 }}>
          Reject Post
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          <DialogContentText sx={{ mb: 2 }}>
            Please provide a reason for rejecting this post. This reason will be visible to the author.
          </DialogContentText>
          <TextField
            autoFocus
            margin="dense"
            id="reason"
            type="text"
            fullWidth
            multiline
            minRows={6}
            size="small"
            variant="outlined"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Enter rejection reason..."
            sx={{
              "& .MuiInputBase-root": {
                height: "auto",
                p: 1.5,
                borderRadius: 1,
              },
              "& .MuiInputBase-input": { p: 0 },
            }}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
          <Button onClick={handleCloseRejectDialog} sx={{ fontWeight: 600 }}>Cancel</Button>
          <Button 
            onClick={handleConfirmReject} 
            variant="contained" 
            color="error"
            sx={{ fontWeight: 600, boxShadow: 'none' }}
          >
            Reject Post
          </Button>
        </DialogActions>
      </Dialog>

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
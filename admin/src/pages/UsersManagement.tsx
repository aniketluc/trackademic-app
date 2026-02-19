import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { DataGrid, type GridColDef, type GridRowModel, type GridCellParams } from '@mui/x-data-grid';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import api from '../lib/api';
import Chip from '@mui/material/Chip';
import Avatar from '@mui/material/Avatar';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import MenuItem from '@mui/material/MenuItem';
import Select, { type SelectChangeEvent } from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import DashboardLayout from '../dashboard/DashboardLayout';
import IconButton from '@mui/material/IconButton';
import DeleteIcon from '@mui/icons-material/Delete';
import Tooltip from '@mui/material/Tooltip';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { alpha, useTheme } from '@mui/material/styles';
import { Card, CardContent, Dialog, DialogTitle, DialogContent, DialogActions, Button } from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';

interface User {
  id: string;
  username: string;
  name: string;
  email: string;
  role: 'user' | 'admin' | 'faculty';
  isEmailVerified: boolean;
  isActive: boolean;
  createdAt: string;
  image: string | null;
}

interface Post {
  id: string;
  title: string;
  type: string;
  verificationStatus: string;
  createdAt: string;
}

const roleColors: Record<string, any> = {
  admin: 'secondary',
  faculty: 'primary',
  user: 'default',
};

const statusColors: Record<string, any> = {
  verified: 'success',
  pending: 'warning',
  rejected: 'error',
};

function UserPostsDialog({ userId, open, onClose, userName }: { userId: string | null, open: boolean, onClose: () => void, userName: string }) {
  const { data: response, isLoading } = useQuery<{ data: Post[], total: number }>({
    queryKey: ['admin', 'users', userId, 'posts'],
    queryFn: async () => {
      const response = await api.get(`/api/admin/users/${userId}/posts`);
      return response.data;
    },
    enabled: !!userId && open,
  });

  const columns: GridColDef<Post>[] = [
    { field: 'title', headerName: 'Title', flex: 1, minWidth: 200 },
    { 
      field: 'type', 
      headerName: 'Type', 
      width: 100,
      renderCell: (params) => <Chip label={params.value} size="small" variant="outlined" />
    },
    {
      field: 'verificationStatus',
      headerName: 'Status',
      width: 120,
      renderCell: (params) => (
        <Chip 
          label={params.value} 
          size="small" 
          color={statusColors[params.value]} 
        />
      ),
    },
    {
      field: 'createdAt',
      headerName: 'Date',
      width: 150,
      valueGetter: (value) => new Date(value).toLocaleDateString(),
    },
  ];

  return (
    <Dialog 
      open={open} 
      onClose={onClose} 
      maxWidth="md" 
      fullWidth
      PaperProps={{
        variant: 'outlined',
        sx: { borderRadius: 2 }
      }}
    >
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 2 }}>
        <Typography variant="h6" fontWeight={700}>Posts by {userName}</Typography>
        <IconButton onClick={onClose} size="small"><CloseRoundedIcon /></IconButton>
      </DialogTitle>
      <DialogContent sx={{ p: 0, height: 500 }}>
        <DataGrid
          rows={response?.data || []}
          columns={columns}
          loading={isLoading}
          density="compact"
          disableRowSelectionOnClick
          sx={{ border: 'none' }}
        />
      </DialogContent>
      <DialogActions sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
        <Button onClick={onClose} variant="outlined" size="small">Close</Button>
      </DialogActions>
    </Dialog>
  );
}

export default function UsersManagement() {
  const theme = useTheme();
  
  React.useEffect(() => {
    document.title = "Users | Admin | Trackademic";
  }, []);

  const queryClient = useQueryClient();
  const [snackbar, setSnackbar] = React.useState<{ children: string; severity: 'success' | 'error' } | null>(null);
  const [viewPostsUser, setViewPostsUser] = React.useState<{ id: string; name: string } | null>(null);
  const [paginationModel, setPaginationModel] = React.useState({
    page: 0,
    pageSize: 10,
  });

  const handleCloseSnackbar = () => setSnackbar(null);

  const { data, isLoading } = useQuery<{ data: User[], total: number }>({
    queryKey: ['admin', 'users', paginationModel.page, paginationModel.pageSize],
    queryFn: async () => {
      const response = await api.get(`/api/admin/users?page=${paginationModel.page + 1}&limit=${paginationModel.pageSize}`);
      return response.data;
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      await api.delete(`/api/admin/users/${userId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      setSnackbar({ children: 'User deleted successfully', severity: 'success' });
    },
    onError: (error: any) => {
      setSnackbar({ children: error.response?.data?.message || 'Failed to delete user', severity: 'error' });
    }
  });

  const processRowUpdate = React.useCallback(
    async (newRow: GridRowModel<User>, oldRow: GridRowModel<User>) => {
      try {
        if (newRow.role !== oldRow.role) {
          await api.patch(`/api/admin/users/${newRow.id}/role`, { role: newRow.role });
        }
        if (newRow.isActive !== oldRow.isActive) {
          await api.patch(`/api/admin/users/${newRow.id}/status`, { isActive: newRow.isActive });
        }
        setSnackbar({ children: 'User updated successfully', severity: 'success' });
        queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
        return newRow;
      } catch (error: any) {
        setSnackbar({ children: error.response?.data?.message || 'Failed to update user', severity: 'error' });
        return oldRow;
      }
    },
    [queryClient],
  );

  const columns: GridColDef<User>[] = [
    { 
      field: 'serialNo', 
      headerName: 'Sr No', 
      width: 70,
      renderCell: (params) => (paginationModel.page * paginationModel.pageSize) + params.api.getAllRowIds().indexOf(params.id) + 1
    },
    // ... (rest of columns)
    {
      field: 'user',
      headerName: 'User',
      flex: 1,
      minWidth: 250,
      renderCell: (params) => (
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ height: '100%' }}>
          <Avatar 
            src={params.row.image || undefined} 
            sx={{ width: 32, height: 32, fontSize: '0.85rem' }}
          >
            {params.row.name[0]}
          </Avatar>
          <Stack spacing={-0.5} justifyContent="center">
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {params.row.name}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              @{params.row.username}
            </Typography>
          </Stack>
        </Stack>
      ),
    },
    { field: 'email', headerName: 'Email', flex: 1, minWidth: 200 },
    { 
        field: 'role', 
        headerName: 'Role', 
        width: 140,
        editable: true,
        type: 'singleSelect',
        valueOptions: ['user', 'faculty', 'admin'],
        renderCell: (params) => (
          <Chip 
            label={params.value} 
            size="small" 
            color={roleColors[params.value]} 
            sx={{ fontWeight: 500, textTransform: 'capitalize' }}
          />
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
            {['user', 'faculty', 'admin'].map((role) => (
              <MenuItem key={role} value={role} disabled={role === params.row.role}>
                <Chip label={role} size="small" color={roleColors[role]} sx={{ textTransform: 'capitalize' }} />
              </MenuItem>
            ))}
          </Select>
        )
    },
    {
      field: 'isActive',
      headerName: 'Status',
      width: 130,
      editable: true,
      type: 'singleSelect',
      valueOptions: [
        { value: true, label: 'Active' },
        { value: false, label: 'Banned' },
      ],
      renderCell: (params) => (
        <Chip
          label={params.value ? 'Active' : 'Banned'}
          size="small"
          color={params.value ? 'success' : 'error'}
          variant={params.value ? 'filled' : 'outlined'}
        />
      ),
      renderEditCell: (params) => (
        <Select
          value={params.value ? 'true' : 'false'}
          fullWidth
          size="small"
          defaultOpen
          onChange={(event: SelectChangeEvent) => {
            const val = event.target.value === 'true';
            params.api.setEditCellValue({ id: params.id, field: params.field, value: val });
            params.api.stopCellEditMode({ id: params.id, field: params.field });
          }}
          sx={{ height: '100%' }}
        >
          <MenuItem value="true" disabled={params.row.isActive === true}>
            <Chip label="Active" size="small" color="success" />
          </MenuItem>
          <MenuItem value="false" disabled={params.row.isActive === false}>
            <Chip label="Banned" size="small" color="error" variant="outlined" />
          </MenuItem>
        </Select>
      )
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 120,
      sortable: false,
      renderCell: (params) => (
        <Stack direction="row" spacing={1} alignItems="center" sx={{ height: '100%' }}>
          <Tooltip title="View User's Posts">
            <IconButton 
              size="small" 
              color="primary" 
              onClick={() => setViewPostsUser({ id: params.row.id, name: params.row.name })}
            >
              <VisibilityIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title={params.row.role === 'admin' ? "Cannot delete admin" : "Delete User"}>
            <span>
              <IconButton 
                size="small" 
                color="error" 
                onClick={() => {
                  if (window.confirm(`Are you sure you want to delete ${params.row.name}?`)) {
                    deleteUserMutation.mutate(params.row.id);
                  }
                }}
                disabled={deleteUserMutation.isPending || params.row.role === 'admin'}
              >
                <DeleteIcon fontSize="small" />
              </IconButton>
            </span>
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
            Users Management
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Double-click cells to update Role or Status. Changes are saved automatically.
          </Typography>
        </Box>
        
        <Card variant="outlined" sx={{ borderRadius: 2, overflow: 'hidden', p: '0 !important' }}>
          <CardContent sx={{ p: '0 !important' }}>
            <Box sx={{ 
              height: 700, 
              width: '100%',
              '& .MuiDataGrid-cell--editable': {
                cursor: 'pointer',
                '&:hover': {
                  backgroundColor: alpha(theme.palette.primary.main, 0.04),
                },
              },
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
              '& .MuiDataGrid-footerContainer': {
                borderTop: `1px solid ${theme.palette.divider}`,
                backgroundColor: alpha(theme.palette.background.paper, 0.5),
              }
            }}>
              <DataGrid<User>
                rows={data?.data || []}
                rowCount={data?.total || 0}
                loading={isLoading}
                pageSizeOptions={[10, 25, 50]}
                paginationModel={paginationModel}
                paginationMode="server"
                onPaginationModelChange={setPaginationModel}
                columns={columns}
                // ... (rest of props)
                isCellEditable={(params: GridCellParams<User>) => {
                  return params.row.role !== 'admin';
                }}
                processRowUpdate={processRowUpdate}
                onProcessRowUpdateError={(error) => {
                  setSnackbar({ children: error.message, severity: 'error' });
                }}
                disableRowSelectionOnClick
                rowHeight={60}
                sx={{
                  border: 'none',
                }}
              />
            </Box>
          </CardContent>
        </Card>
      </Box>
      
      <UserPostsDialog 
        open={!!viewPostsUser} 
        userId={viewPostsUser?.id || null} 
        userName={viewPostsUser?.name || ''} 
        onClose={() => setViewPostsUser(null)} 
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

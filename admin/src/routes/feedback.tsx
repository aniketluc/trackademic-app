import { createFileRoute, redirect } from '@tanstack/react-router';
import { Box, Typography, Paper } from '@mui/material';
import DashboardLayout from '../dashboard/DashboardLayout';

export const Route = createFileRoute('/feedback')({
  component: () => (
    <DashboardLayout>
      <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
          <Typography variant="h4" sx={{ mb: 2, fontWeight: 600 }}>Admin Feedback</Typography>
          <Paper sx={{ p: 3 }}>
              <Typography>Submit feedback regarding the admin management system here.</Typography>
          </Paper>
      </Box>
    </DashboardLayout>
  ),
  beforeLoad: ({ context }: any) => {
    if (!context.auth.isAuthenticated) {
      throw redirect({
        to: '/login',
      });
    }
  },
});

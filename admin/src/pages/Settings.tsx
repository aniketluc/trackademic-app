import * as React from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { 
    Card, 
    CardContent, 
    Stack, 
    TextField, 
    Button, 
    Divider, 
    Switch, 
    ListItem, 
    ListItemText, 
    List, 
    Avatar,
    Alert,
    Snackbar
} from '@mui/material';
import Grid from '@mui/material/Grid';
import { useTheme, alpha } from '@mui/material/styles';
import DashboardLayout from '../dashboard/DashboardLayout';
import { useAppSelector } from '../store/hooks';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import NotificationsActiveRoundedIcon from '@mui/icons-material/NotificationsActiveRounded';
import SecurityRoundedIcon from '@mui/icons-material/SecurityRounded';

export default function Settings() {
    const theme = useTheme();

    React.useEffect(() => {
        document.title = "Settings | Admin | Trackademic";
    }, []);

    const user = useAppSelector((state) => state.auth.user);
    const [snackbar, setSnackbar] = React.useState<{ children: string; severity: 'success' | 'error' } | null>(null);

    const handleSave = () => {
        setSnackbar({ children: 'Settings updated successfully', severity: 'success' });
    };

    return (
        <DashboardLayout>
            <Box sx={{ width: '100%', maxWidth: '1000px' }}>
                <Box sx={{ mb: 4 }}>
                    <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: '-1px' }}>Settings</Typography>
                    <Typography variant="body2" color="text.secondary">Manage your admin profile and platform configuration.</Typography>
                </Box>

                <Stack spacing={4}>
                    {/* Profile Settings */}
                    <Box>
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                            <PersonOutlineRoundedIcon color="primary" fontSize="small" />
                            <Typography variant="subtitle1" fontWeight={700}>Admin Profile</Typography>
                        </Stack>
                        <Card variant="outlined" sx={{ borderRadius: 2 }}>
                            <CardContent sx={{ p: 3 }}>
                                <Grid container spacing={4} alignItems="center">
                                    <Grid size={{ xs: 12, md: 'auto' }}>
                                        <Stack alignItems="center" spacing={2}>
                                            <Avatar 
                                                src={user?.image || undefined} 
                                                sx={{ 
                                                    width: 100, height: 100, 
                                                    fontSize: '2rem', 
                                                    bgcolor: alpha(theme.palette.primary.main, 0.1), 
                                                    color: 'primary.main', 
                                                    border: `2px solid ${theme.palette.divider}` 
                                                }}
                                            >
                                                {user?.name?.[0]}
                                            </Avatar>
                                            <Button size="small" variant="outlined" sx={{ textTransform: 'none', fontWeight: 700 }}>Change Avatar</Button>
                                        </Stack>
                                    </Grid>
                                    <Grid size={{ xs: 12, md: "grow" }}>
                                        <Grid container spacing={2}>
                                            <Grid size={{ xs: 12, sm: 6 }}>
                                                <Typography variant="caption" sx={{ fontWeight: 700, mb: 0.5, display: 'block', color: 'text.secondary' }}>FULL NAME</Typography>
                                                <TextField 
                                                    fullWidth 
                                                    placeholder="Enter your full name" 
                                                    defaultValue={user?.name} 
                                                    size="small" 
                                                    sx={{ '& .MuiInputBase-root': { height: '2.25rem' } }}
                                                />
                                            </Grid>
                                            <Grid size={{ xs: 12, sm: 6 }}>
                                                <Typography variant="caption" sx={{ fontWeight: 700, mb: 0.5, display: 'block', color: 'text.secondary' }}>USERNAME</Typography>
                                                <TextField 
                                                    fullWidth 
                                                    placeholder="Your unique username" 
                                                    defaultValue={user?.username} 
                                                    size="small" 
                                                    disabled 
                                                    sx={{ '& .MuiInputBase-root': { height: '2.25rem' } }}
                                                />
                                            </Grid>
                                            <Grid size={12}>
                                                <Typography variant="caption" sx={{ fontWeight: 700, mb: 0.5, display: 'block', color: 'text.secondary' }}>EMAIL ADDRESS</Typography>
                                                <TextField 
                                                    fullWidth 
                                                    placeholder="name@example.com" 
                                                    defaultValue={user?.email} 
                                                    size="small" 
                                                    sx={{ '& .MuiInputBase-root': { height: '2.25rem' } }}
                                                />
                                            </Grid>
                                        </Grid>
                                    </Grid>
                                </Grid>
                            </CardContent>
                        </Card>
                    </Box>

                    {/* Platform Configuration */}
                    <Box>
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                            <NotificationsActiveRoundedIcon color="primary" fontSize="small" />
                            <Typography variant="subtitle1" fontWeight={700}>System Configuration</Typography>
                        </Stack>
                        <Card variant="outlined" sx={{ borderRadius: 2 }}>
                            <CardContent sx={{ p: 0 }}>
                                <List disablePadding>
                                    <ListItem sx={{ px: 3, py: 2 }}>
                                        <ListItemText 
                                            primary={<Typography variant="body2" fontWeight={600}>Email Notifications</Typography>}
                                            secondary="Receive alerts for new pending posts"
                                        />
                                        <Switch defaultChecked size="small" />
                                    </ListItem>
                                    <Divider />
                                    <ListItem sx={{ px: 3, py: 2 }}>
                                        <ListItemText 
                                            primary={<Typography variant="body2" fontWeight={600}>AI Auto-Review</Typography>}
                                            secondary="Automatically run AI analysis on new submissions"
                                        />
                                        <Switch defaultChecked size="small" />
                                    </ListItem>
                                    <Divider />
                                    <ListItem sx={{ px: 3, py: 2 }}>
                                        <ListItemText 
                                            primary={<Typography variant="body2" fontWeight={600}>User Registration Alerts</Typography>}
                                            secondary="Notify when new researchers join the platform"
                                        />
                                        <Switch size="small" />
                                    </ListItem>
                                </List>
                            </CardContent>
                        </Card>
                    </Box>

                    {/* Security */}
                    <Box>
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                            <SecurityRoundedIcon color="primary" fontSize="small" />
                            <Typography variant="subtitle1" fontWeight={700}>Security</Typography>
                        </Stack>
                        <Card variant="outlined" sx={{ borderRadius: 2 }}>
                            <CardContent sx={{ p: 3 }}>
                                <Stack spacing={3}>
                                    <Box>
                                        <Typography variant="body2" fontWeight={600} gutterBottom>Two-Factor Authentication</Typography>
                                        <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
                                            Add an extra layer of security to your admin account.
                                        </Typography>
                                        <Button variant="outlined" color="primary" size="small" sx={{ textTransform: 'none', fontWeight: 700 }}>Enable 2FA</Button>
                                    </Box>
                                    <Divider />
                                    <Box>
                                        <Typography variant="body2" fontWeight={600} gutterBottom>Password Management</Typography>
                                        <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
                                            Regularly updating your password helps keep your account secure.
                                        </Typography>
                                        <Button variant="outlined" color="inherit" size="small" sx={{ textTransform: 'none', fontWeight: 700 }}>Update Password</Button>
                                    </Box>
                                </Stack>
                            </CardContent>
                        </Card>
                    </Box>

                    <Box sx={{ py: 2, display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
                        <Button variant="text" color="inherit" sx={{ fontWeight: 700, textTransform: 'none' }}>Cancel</Button>
                        <Button 
                            variant="contained" 
                            color="primary" 
                            disableElevation 
                            onClick={handleSave}
                            sx={{ fontWeight: 700, textTransform: 'none', px: 4, borderRadius: 1.5 }}
                        >
                            Save Changes
                        </Button>
                    </Box>
                </Stack>
            </Box>

            {snackbar && (
                <Snackbar
                    open
                    anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
                    onClose={() => setSnackbar(null)}
                    autoHideDuration={4000}
                >
                    <Alert severity={snackbar.severity} sx={{ width: '100%', borderRadius: 2 }}>{snackbar.children}</Alert>
                </Snackbar>
            )}
        </DashboardLayout>
    );
}

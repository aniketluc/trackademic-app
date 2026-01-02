import * as React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemAvatar from '@mui/material/ListItemAvatar';
import ListItemText from '@mui/material/ListItemText';
import Avatar from '@mui/material/Avatar';
import Divider from '@mui/material/Divider';
import NotificationsRoundedIcon from '@mui/icons-material/NotificationsRounded';
import CircleIcon from '@mui/icons-material/Circle';
import MenuButton from './MenuButton';
import api from '../../lib/api';
import { useNavigate } from '@tanstack/react-router';

dayjs.extend(relativeTime);

interface Notification {
  id: number;
  type: string;
  content: string;
  isRead: boolean;
  referenceId: number | null;
  createdAt: string;
  sender?: {
    id: number;
    name: string;
    username: string;
    image: string | null;
  };
}

export default function AdminNotifications() {
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data: notifications = [] } = useQuery<Notification[]>({
    queryKey: ['admin', 'notifications'],
    queryFn: async () => {
      const res = await api.get('/api/notifications');
      return res.data;
    },
  });

  const { data: unreadData } = useQuery<{ count: number }>({
    queryKey: ['admin', 'notifications', 'unread'],
    queryFn: async () => {
      const res = await api.get('/api/notifications/unread-count');
      return res.data;
    },
  });

  const markReadMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.post(`/api/notifications/${id}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'notifications'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'notifications', 'unread'] });
    },
  });

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleNotificationClick = (n: Notification) => {
    if (!n.isRead) {
      markReadMutation.mutate(n.id);
    }
    handleClose();

    // Navigate to relevant page
    if (n.type === 'new_post_created' && n.referenceId) {
        navigate({ to: '/posts/pending' }); // Or wherever pending posts are
    }
  };

  const unreadCount = unreadData?.count || 0;

  return (
    <>
      <MenuButton 
        showBadge={unreadCount > 0} 
        aria-label="Open notifications"
        onClick={handleClick}
      >
        <NotificationsRoundedIcon />
      </MenuButton>
      <Menu
        anchorEl={anchorEl}
        id="notifications-menu"
        open={open}
        onClose={handleClose}
        onClick={handleClose}
        PaperProps={{
          elevation: 0,
          sx: {
            overflow: 'visible',
            filter: 'drop-shadow(0px 2px 8px rgba(0,0,0,0.32))',
            mt: 1.5,
            width: 360,
            maxHeight: 480,
            '&:before': {
              content: '""',
              display: 'block',
              position: 'absolute',
              top: 0,
              right: 14,
              width: 10,
              height: 10,
              bgcolor: 'background.paper',
              transform: 'translateY(-50%) rotate(45deg)',
              zIndex: 0,
            },
          },
        }}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <Box sx={{ p: 2, pb: 1 }}>
            <Typography variant="h6" fontWeight="bold">Notifications</Typography>
        </Box>
        <Divider />
        <Box sx={{ maxHeight: 400, overflowY: 'auto' }}>
            <List sx={{ p: 0 }}>
                {notifications.length === 0 ? (
                    <ListItem>
                        <ListItemText primary="No notifications" secondary="You're all caught up!" />
                    </ListItem>
                ) : (
                    notifications.map((n) => (
                        <MenuItem 
                            key={n.id} 
                            onClick={() => handleNotificationClick(n)}
                            sx={{ 
                                whiteSpace: 'normal', 
                                alignItems: 'flex-start',
                                py: 1.5,
                                bgcolor: n.isRead ? 'transparent' : 'action.hover',
                                borderBottom: 1,
                                borderColor: 'divider'
                            }}
                        >
                            <ListItemAvatar>
                                <Avatar src={n.sender?.image || undefined} alt={n.sender?.name || 'System'}>
                                    {n.sender?.name?.[0] || 'S'}
                                </Avatar>
                            </ListItemAvatar>
                            <ListItemText 
                                primary={
                                    <Box component="span" sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                                        <Typography variant="subtitle2" component="span" fontWeight="bold">
                                            {n.sender?.name || 'System'}
                                        </Typography>
                                        {!n.isRead && (
                                            <CircleIcon color="primary" sx={{ width: 8, height: 8, ml: 1, flexShrink: 0 }} />
                                        )}
                                    </Box>
                                }
                                secondary={
                                    <>
                                        <Typography variant="body2" color="text.primary" component="span" display="block" sx={{ mb: 0.5, lineHeight: 1.3 }}>
                                            {n.content}
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary">
                                            {dayjs(n.createdAt).fromNow()}
                                        </Typography>
                                    </>
                                }
                            />
                        </MenuItem>
                    ))
                )}
            </List>
        </Box>
      </Menu>
    </>
  );
}

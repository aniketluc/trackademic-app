import { styled } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import MuiDrawer, { drawerClasses } from '@mui/material/Drawer';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useAppSelector } from '../../store/hooks';
import MenuContent from './MenuContent';
import OptionsMenu from './OptionsMenu';

const drawerWidth = 240;

const Drawer = styled(MuiDrawer)({
  width: drawerWidth,
  flexShrink: 0,
  boxSizing: 'border-box',
  mt: 10,
  [`& .${drawerClasses.paper}`]: {
    width: drawerWidth,
    boxSizing: 'border-box',
  },
});

export default function SideMenu() {
  const user = useAppSelector((state) => state.auth.user);

  return (
    <Drawer
      variant="permanent"
      sx={{
        display: { xs: 'none', md: 'block' },
        [`& .${drawerClasses.paper}`]: {
          backgroundColor: 'background.paper',
        },
      }}
    >
      <Box
        sx={{
          display: 'flex',
          mt: 'calc(var(--template-frame-height, 0px) + 4px)',
          p: 2,
          alignItems: 'center',
          gap: 1.5
        }}
      >
        <Box sx={{ 
            width: 36, 
            height: 36, 
            borderRadius: 1.5, 
            bgcolor: (theme) => theme.palette.mode === 'dark' ? 'white' : '#18181b',
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            color: (theme) => theme.palette.mode === 'dark' ? 'black' : 'white',
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
        }}>
            <Typography sx={{ fontFamily: 'serif', fontSize: '1.25rem', fontStyle: 'italic', lineHeight: 1 }}>
                Σ
            </Typography>
        </Box>
        <Typography variant="h6" sx={{ fontWeight: 800, letterSpacing: '-0.5px', color: 'text.primary' }}>
            Trackademic
        </Typography>
      </Box>
      <Divider />
      <Box
        sx={{
          overflow: 'auto',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          // Hide scrollbar but keep functionality
          msOverflowStyle: 'none',
          scrollbarWidth: 'none',
          '&::-webkit-scrollbar': {
            display: 'none',
          },
        }}
      >
        <MenuContent />
      </Box>
      <Stack
        direction="row"
        sx={{
          p: 2,
          gap: 1,
          alignItems: 'center',
          borderTop: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Avatar
          sizes="small"
          alt={user?.name || user?.email || 'User'}
          src={user?.image || "/static/images/avatar/7.jpg"}
          sx={{ width: 36, height: 36 }}
        >
          {user?.name?.[0]}
        </Avatar>
        <Box sx={{ mr: 'auto', minWidth: 0 }}>
          <Typography 
            variant="body2" 
            sx={{ 
                fontWeight: 500, 
                lineHeight: '16px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
            }}
          >
            {user?.name || 'Admin User'}
          </Typography>
          <Typography 
            variant="caption" 
            sx={{ 
                color: 'text.secondary',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                display: 'block'
            }}
          >
            {user?.email || 'admin@trackademic.com'}
          </Typography>
        </Box>
        <OptionsMenu />
      </Stack>
    </Drawer>
  );
}

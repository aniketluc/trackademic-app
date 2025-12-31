import { styled } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import Breadcrumbs, { breadcrumbsClasses } from '@mui/material/Breadcrumbs';
import NavigateNextRoundedIcon from '@mui/icons-material/NavigateNextRounded';
import { useLocation } from '@tanstack/react-router';

const StyledBreadcrumbs = styled(Breadcrumbs)(({ theme }) => ({
  margin: theme.spacing(1, 0),
  [`& .${breadcrumbsClasses.separator}`]: {
    color: (theme.vars || theme).palette.action.disabled,
    margin: 1,
  },
  [`& .${breadcrumbsClasses.ol}`]: {
    alignItems: 'center',
  },
}));

function formatPathname(path: string) {
    if (!path || path === '/') return 'Home';
    const parts = path.split('/').filter(Boolean);
    const lastPart = parts[parts.length - 1];
    return lastPart.charAt(0).toUpperCase() + lastPart.slice(1).replace(/-/g, ' ');
}

export default function NavbarBreadcrumbs() {
  const location = useLocation();
  const pathTitle = formatPathname(location.pathname);

  return (
    <StyledBreadcrumbs
      aria-label="breadcrumb"
      separator={<NavigateNextRoundedIcon fontSize="small" />}
    >
      <Typography variant="body1">Dashboard</Typography>
      {location.pathname !== '/' && (
        <Typography variant="body1" sx={{ color: 'text.primary', fontWeight: 600 }}>
            {pathTitle}
        </Typography>
      )}
      {location.pathname === '/' && (
        <Typography variant="body1" sx={{ color: 'text.primary', fontWeight: 600 }}>
            Home
        </Typography>
      )}
    </StyledBreadcrumbs>
  );
}

import * as React from 'react';
import FormControl from '@mui/material/FormControl';
import InputAdornment from '@mui/material/InputAdornment';
import OutlinedInput from '@mui/material/OutlinedInput';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import List from '@mui/material/List';
import ListItemText from '@mui/material/ListItemText';
import ListItemAvatar from '@mui/material/ListItemAvatar';
import ListItemButton from '@mui/material/ListItemButton';
import Avatar from '@mui/material/Avatar';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import ArticleIcon from '@mui/icons-material/Article';
import PersonIcon from '@mui/icons-material/Person';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import InboxIcon from '@mui/icons-material/Inbox';
import { useQuery } from '@tanstack/react-query';
import api from '../../lib/api';
import { useNavigate } from '@tanstack/react-router';
import { alpha, useTheme } from '@mui/material/styles';

interface SearchResult {
  users: Array<{
    id: number;
    username: string;
    name: string;
    image: string | null;
    headline: string | null;
  }>;
  posts: Array<{
    id: number;
    title: string;
    description: string | null;
    type: string;
    createdAt: string;
    author: {
      username: string;
      name: string;
      image: string | null;
    };
  }>;
}

export default function Search() {
  const theme = useTheme();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const [debouncedQuery, setDebouncedQuery] = React.useState('');
  const navigate = useNavigate();

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const { data, isLoading } = useQuery<SearchResult>({
    queryKey: ['admin', 'search', debouncedQuery],
    queryFn: async () => {
      if (!debouncedQuery) return { users: [], posts: [] };
      const res = await api.get(`/api/search?q=${encodeURIComponent(debouncedQuery)}`);
      return res.data;
    },
    enabled: !!debouncedQuery,
  });

  const handleOpen = () => setOpen(true);
  const handleClose = () => {
    setOpen(false);
    setQuery('');
  };

  const handleNavigate = (path: string) => {
    navigate({ to: path });
    handleClose();
  };

  return (
    <>
      <FormControl sx={{ width: { xs: '100%', md: '25ch' } }} variant="outlined" onClick={handleOpen}>
        <OutlinedInput
          size="small"
          id="search"
          placeholder="Search…"
          sx={{ 
            flexGrow: 1, 
            cursor: 'text', 
            borderRadius: 2,
            bgcolor: (theme) => alpha(theme.palette.action.disabledBackground, 0.05),
            '&:hover': {
                bgcolor: (theme) => alpha(theme.palette.action.disabledBackground, 0.1),
            },
            '& .MuiOutlinedInput-notchedOutline': {
                borderColor: (theme) => alpha(theme.palette.divider, 0.5),
            },
            transition: 'all 0.2s',
          }}
          startAdornment={
            <InputAdornment position="start" sx={{ color: 'text.secondary' }}>
              <SearchRoundedIcon fontSize="small" />
            </InputAdornment>
          }
          inputProps={{
            'aria-label': 'search',
            readOnly: true,
          }}
        />
      </FormControl>

      <Dialog 
        open={open} 
        onClose={handleClose} 
        maxWidth="sm" 
        fullWidth
        scroll="paper"
        BackdropProps={{
            sx: {
                backdropFilter: 'blur(4px)',
                backgroundColor: 'rgba(0, 0, 0, 0.2)',
            }
        }}
        PaperProps={{
            variant: "outlined",
            sx: { 
                position: 'fixed', 
                top: { xs: '10%', md: '15%' },
                m: 2, 
                maxHeight: '600px',
                width: '100%',
                borderRadius: 3,
                backgroundImage: 'none',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                bgcolor: 'background.paper',
                overflow: 'hidden',
            }
        }}
      >
        <DialogContent sx={{ p: 0, display: 'flex', flexDirection: 'column', height: '100%' }}>
            <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1 }}>
                <SearchRoundedIcon color="action" />
                <OutlinedInput
                    autoFocus
                    fullWidth
                    size="small"
                    placeholder="Search users, posts, or keywords..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    sx={{ 
                        '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
                        fontSize: '1rem',
                        p: 0,
                    }}
                    inputProps={{ sx: { p: 1 } }}
                    endAdornment={
                        isLoading && query ? (
                            <CircularProgress size={20} color="inherit" sx={{ opacity: 0.5 }} />
                        ) : (
                            <Box sx={{ 
                                display: { xs: 'none', sm: 'flex' }, 
                                border: 1, 
                                borderColor: 'divider', 
                                borderRadius: 1, 
                                px: 1, 
                                py: 0.5, 
                                bgcolor: 'action.hover' 
                            }}>
                                <Typography variant="caption" fontWeight={700} color="text.secondary">ESC</Typography>
                            </Box>
                        )
                    }
                />
            </Box>
            
            <Box sx={{ overflowY: 'auto', flexGrow: 1, minHeight: 300 }}>
                {!query && (
                    <Box sx={{ p: 6, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'text.secondary', gap: 2, height: '100%' }}>
                        <SearchRoundedIcon sx={{ fontSize: 48, opacity: 0.2 }} />
                        <Typography variant="body2" fontWeight="medium">Type to search across Trackademic</Typography>
                    </Box>
                )}

                {query && !isLoading && data?.users.length === 0 && data?.posts.length === 0 && (
                    <Box sx={{ p: 6, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'text.secondary', gap: 2 }}>
                        <InboxIcon sx={{ fontSize: 48, opacity: 0.2 }} />
                        <Typography variant="body2">No results found for "{query}"</Typography>
                    </Box>
                )}

                {(data?.users?.length ?? 0) > 0 && (
                    <Box>
                        <Typography variant="caption" sx={{ px: 3, py: 1.5, display: 'flex', alignItems: 'center', gap: 1, fontWeight: 700, color: 'text.secondary', bgcolor: alpha(theme.palette.action.focus, 0.05) }}>
                            <PersonIcon fontSize="inherit" /> PEOPLE
                        </Typography>
                        <List disablePadding>
                            {data!.users.map((user) => (
                                <ListItemButton 
                                    key={user.id} 
                                    onClick={() => handleNavigate(`/users/${user.id}/posts`)}
                                    sx={{ px: 3, py: 1.5 }}
                                >
                                    <ListItemAvatar>
                                        <Avatar 
                                            src={user.image || undefined} 
                                            alt={user.name}
                                            sx={{ width: 36, height: 36, border: `1px solid ${theme.palette.divider}` }}
                                        >
                                            {user.name[0]}
                                        </Avatar>
                                    </ListItemAvatar>
                                    <ListItemText 
                                        primary={<Typography variant="body2" fontWeight="600">{user.name}</Typography>}
                                        secondary={`@${user.username}`} 
                                    />
                                    <ChevronRightIcon fontSize="small" color="action" sx={{ opacity: 0.5 }} />
                                </ListItemButton>
                            ))}
                        </List>
                        <Divider />
                    </Box>
                )}

                {(data?.posts?.length ?? 0) > 0 && (
                    <Box>
                        <Typography variant="caption" sx={{ px: 3, py: 1.5, display: 'flex', alignItems: 'center', gap: 1, fontWeight: 700, color: 'text.secondary', bgcolor: alpha(theme.palette.action.focus, 0.05) }}>
                            <ArticleIcon fontSize="inherit" /> PUBLICATIONS
                        </Typography>
                        <List disablePadding>
                            {data!.posts.map((post) => (
                                <ListItemButton 
                                    key={post.id} 
                                    onClick={() => handleNavigate(`/posts?postId=${post.id}`)}
                                    sx={{ px: 3, py: 1.5 }}
                                >
                                    <ListItemText 
                                        primary={
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                                                <Typography variant="body2" fontWeight="600" noWrap sx={{ maxWidth: '80%' }}>
                                                    {post.title}
                                                </Typography>
                                                <Chip 
                                                    label={post.type} 
                                                    size="small" 
                                                    variant="outlined" 
                                                    color="primary"
                                                    sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700, borderRadius: 1 }} 
                                                />
                                            </Box>
                                        }
                                        secondary={
                                            <Typography variant="caption" color="text.secondary">
                                                by {post.author.name} • {new Date(post.createdAt).toLocaleDateString()}
                                            </Typography>
                                        }
                                    />
                                    <ChevronRightIcon fontSize="small" color="action" sx={{ opacity: 0.5 }} />
                                </ListItemButton>
                            ))}
                        </List>
                    </Box>
                )}
            </Box>
        </DialogContent>
      </Dialog>
    </>
  );
}

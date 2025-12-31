import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import ErrorIcon from "@mui/icons-material/Error";
import PsychologyIcon from "@mui/icons-material/Psychology";
import RefreshIcon from "@mui/icons-material/Refresh";
import ScienceIcon from "@mui/icons-material/Science";
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  LinearProgress,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Dialog as MuiDialog,
  Stack,
  Typography,
} from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import { useQuery } from "@tanstack/react-query";
import * as React from "react";
import api from "../../lib/api";

interface AnalysisResult {
  source: string;
  found: boolean;
  data?: any;
  error?: string;
}

function getTrustScoreColor(score: number) {
  if (score >= 80) return "success";
  if (score >= 50) return "warning";
  return "error";
}

interface ReviewDialogProps {
  postId: number | null;
  open: boolean;
  onClose: () => void;
  onApprove?: (id: number) => void;
  onReject?: (id: number) => void;
}

export default function ReviewDialog({
  postId,
  open,
  onClose,
  onApprove,
  onReject,
}: ReviewDialogProps) {
  const theme = useTheme();
  const [isRefreshing, setIsRefreshing] = React.useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["admin", "posts", postId, "analyze"],
    queryFn: async () => {
      if (!postId) return null;
      const response = await api.get(
        `/api/admin/posts/${postId}/analyze${
          isRefreshing ? "?refresh=true" : ""
        }`
      );
      if (isRefreshing) setIsRefreshing(false);
      return response.data;
    },
    enabled: !!postId && open,
  });

  const handleRefresh = () => {
    setIsRefreshing(true);
    refetch();
  };

  const insights = data?.insights || data?.post?.insights;
  const trustScore = Number(insights?.trustScore || 0);
  const scoreColor = getTrustScoreColor(trustScore);

  return (
    <MuiDialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        variant: "outlined",
        sx: {
          borderRadius: 2,
          backgroundImage: "none",
        },
      }}
    >
      <DialogTitle sx={{ 
        p: 2,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: `1px solid ${theme.palette.divider}`,
      }}>
        <Stack direction="row" alignItems="center" spacing={1.5}>
            <Box sx={{ 
                display: 'flex', 
                p: 1, 
                borderRadius: 1, 
                bgcolor: alpha(theme.palette.primary.main, 0.1),
                color: 'primary.main'
            }}>
                <ScienceIcon fontSize="small" />
            </Box>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>Post Analysis & Verification</Typography>
        </Stack>
        <IconButton onClick={onClose} size="small"><CloseRoundedIcon fontSize="small" /></IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
        {isLoading || isRefreshing ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 10, gap: 2 }}>
            <CircularProgress size={32} />
            <Typography variant="body2" color="text.secondary">Analyzing post content and verifying registries...</Typography>
          </Box>
        ) : data ? (
          <>
            {/* Trust Score Section */}
            <Card variant="outlined">
              <CardContent sx={{ p: 2 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 1 }}>
                    <Box>
                        <Typography variant="subtitle2" color="text.secondary" fontWeight={600}>TRUST SCORE</Typography>
                        <Typography variant="h4" fontWeight={800} color={`${scoreColor}.main`} sx={{ display: 'flex', alignItems: 'baseline' }}>
                            {trustScore}<Typography component="span" variant="h6" fontWeight={700} sx={{ ml: 0.5 }}>%</Typography>
                        </Typography>
                    </Box>
                    <Chip 
                        label={trustScore >= 50 ? "Verified Profile" : "Low Confidence"} 
                        color={scoreColor} 
                        size="small" 
                        sx={{ fontWeight: 700, borderRadius: 1 }}
                    />
                </Stack>
                <LinearProgress 
                    variant="determinate" 
                    value={trustScore} 
                    color={scoreColor}
                    sx={{ height: 10, borderRadius: 5, mb: 1, bgcolor: alpha(theme.palette[scoreColor].main, 0.1) }}
                />
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>
                    Overall confidence rating based on metadata analysis and registry checks.
                </Typography>
              </CardContent>
            </Card>

            {/* Post Information */}
            <Box>
                <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1, fontWeight: 700, textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: '0.5px' }}>
                    Post Content
                </Typography>
                <Card variant="outlined">
                    <CardContent sx={{ p: 2 }}>
                        <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 700, lineHeight: 1.3 }}>{data.post?.title}</Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 2, lineHeight: 1.6 }}>{data.post?.description}</Typography>
                        <Stack direction="row" spacing={1} alignItems="center">
                            <Avatar sx={{ width: 24, height: 24, fontSize: '0.75rem', bgcolor: 'primary.main' }}>{data.post?.author?.name?.[0]}</Avatar>
                            <Typography variant="caption" fontWeight={700}>{data.post?.author?.name}</Typography>
                            <Typography variant="caption" color="text.secondary">@{data.post?.author?.username}</Typography>
                        </Stack>
                    </CardContent>
                </Card>
            </Box>

            {/* AI Insights */}
            <Box>
                <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1, fontWeight: 700, textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: '0.5px' }}>
                    AI Verification Insights
                </Typography>
                <Card variant="outlined" sx={{ bgcolor: alpha(theme.palette.background.paper, 0.4) }}>
                    <CardContent sx={{ p: 2 }}>
                        <Stack spacing={2}>
                            <Box>
                                <Typography variant="caption" color="text.secondary" fontWeight={800} sx={{ letterSpacing: '0.5px' }}>SUMMARY</Typography>
                                <Typography variant="body2" sx={{ mt: 0.5, fontWeight: 500 }}>{insights?.summary || "No summary available."}</Typography>
                            </Box>
                            <Box>
                                <Typography variant="caption" color="text.secondary" fontWeight={800} sx={{ letterSpacing: '0.5px' }}>RELEVANCE POINTS</Typography>
                                <List dense disablePadding sx={{ mt: 0.5 }}>
                                    {insights?.insights?.map((point: string, i: number) => (
                                        <ListItem key={i} disablePadding sx={{ py: 0.5 }}>
                                            <ListItemIcon sx={{ minWidth: 24 }}><PsychologyIcon sx={{ fontSize: '1rem', color: 'primary.main' }} /></ListItemIcon>
                                            <ListItemText primary={point} primaryTypographyProps={{ variant: 'body2', fontWeight: 500 }} />
                                        </ListItem>
                                    ))}
                                </List>
                            </Box>
                        </Stack>
                    </CardContent>
                </Card>
            </Box>

            {/* Registry Verification */}
            {data.post?.type === 'research' && (
                <Box>
                    <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1, fontWeight: 700, textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: '0.5px' }}>
                        Registry Authenticity
                    </Typography>
                    <Stack spacing={1}>
                        {data.analysis?.map((res: AnalysisResult, idx: number) => (
                            <Card key={idx} variant="outlined" sx={{ 
                                bgcolor: res.found ? alpha(theme.palette.success.main, 0.02) : alpha(theme.palette.error.main, 0.02),
                                borderColor: res.found ? alpha(theme.palette.success.main, 0.1) : alpha(theme.palette.error.main, 0.1),
                                transition: 'all 0.2s ease',
                                '&:hover': {
                                    borderColor: res.found ? alpha(theme.palette.success.main, 0.3) : alpha(theme.palette.error.main, 0.3),
                                }
                            }}>
                                <CardContent sx={{ p: 1.5 }}>
                                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                                        <Stack direction="row" spacing={1.5} alignItems="center">
                                            {res.found ? <VerifiedUserIcon color="success" fontSize="small" /> : <ErrorIcon color="error" fontSize="small" />}
                                            <Box>
                                                <Typography variant="body2" fontWeight={700}>{res.source}</Typography>
                                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: -0.2 }}>
                                                    {res.found ? (res.data?.title || 'Record confirmed') : (res.error || 'No matching record found')}
                                                </Typography>
                                            </Box>
                                        </Stack>
                                        {res.found && (res.data?.URL || res.data?.doi) && (
                                            <IconButton 
                                                size="small"
                                                component="a"
                                                href={res.data.URL || `https://doi.org/${res.data.doi}`} 
                                                target="_blank"
                                                sx={{ color: 'text.secondary' }}
                                            >
                                                <OpenInNewRoundedIcon sx={{ fontSize: '1rem' }} />
                                            </IconButton>
                                        )}
                                    </Stack>
                                </CardContent>
                            </Card>
                        ))}
                    </Stack>
                </Box>
            )}
          </>
        ) : (
          <Box sx={{ py: 4, textAlign: 'center' }}>
            <Typography color="error" variant="body2">Failed to load analysis data.</Typography>
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 2, borderTop: `1px solid ${theme.palette.divider}`, gap: 1 }}>
        <Button 
            variant="text" 
            size="small" 
            startIcon={<RefreshIcon />} 
            onClick={handleRefresh}
            disabled={isLoading || isRefreshing}
            sx={{ fontWeight: 600, textTransform: 'none' }}
        >
            Re-Analyze
        </Button>
        <Box sx={{ flexGrow: 1 }} />
        <Button onClick={onClose} variant="outlined" color="inherit" size="small" sx={{ fontWeight: 600, textTransform: 'none', borderRadius: 1.5 }}>Close</Button>
        {onReject && (
          <Button variant="contained" color="error" size="small" onClick={() => { if (postId) onReject(postId); onClose(); }} sx={{ fontWeight: 600, boxShadow: 'none', textTransform: 'none', borderRadius: 1.5 }}>
            Reject
          </Button>
        )}
        {onApprove && (
          <Button variant="contained" color="success" size="small" onClick={() => { if (postId) onApprove(postId); onClose(); }} sx={{ fontWeight: 600, boxShadow: 'none', textTransform: 'none', borderRadius: 1.5 }}>
            Approve
          </Button>
        )}
      </DialogActions>
    </MuiDialog>
  );
}

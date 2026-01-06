import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import ErrorIcon from "@mui/icons-material/Error";
import OpenInNewRoundedIcon from "@mui/icons-material/OpenInNewRounded";
import PsychologyIcon from "@mui/icons-material/Psychology";
import RefreshIcon from "@mui/icons-material/Refresh";
import ScienceIcon from "@mui/icons-material/Science";
import VerifiedUserIcon from "@mui/icons-material/VerifiedUser";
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
import { useTheme } from "@mui/material/styles";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as React from "react";
import api from "../../lib/api";

interface AnalysisResult {
  source: string;
  found: boolean;
  data?: {
    title?: string;
    URL?: string;
    doi?: string;
    [key: string]: unknown;
  };
  error?: string;
}

function getTrustScoreColor(score: number) {
  if (score >= 80) return "success";
  if (score >= 50) return "warning";
  return "error";
}

import { TextField } from "@mui/material";

interface ReviewDialogProps {
  postId: string | null;
  open: boolean;
  onClose: () => void;
  onApprove?: (id: string) => void;
  onReject?: (id: string, reason?: string) => void;
}

export default function ReviewDialog({
  postId,
  open,
  onClose,
  onApprove,
  onReject,
}: ReviewDialogProps) {
  const theme = useTheme();
  const queryClient = useQueryClient();
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = React.useState(false);
  const [rejectReason, setRejectReason] = React.useState("");

  const { data, isLoading } = useQuery({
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
    queryClient.invalidateQueries({ queryKey: ["admin", "posts", postId, "analyze"] });
  };

  const handleRejectConfirm = () => {
    if (postId && onReject) {
        onReject(postId, rejectReason);
    }
    setRejectDialogOpen(false);
    setRejectReason("");
    onClose();
  };

  const insights = data?.insights;

  let trustScore = 0;
  if (insights) {
    const rawScore = insights.trustScore ?? insights.trust_score;
    if (rawScore !== undefined && rawScore !== null) {
      trustScore = Number(rawScore);
    }
  }

  const scoreColor = getTrustScoreColor(trustScore);
  const isAnalysisPending = isRefreshing || (!insights && data);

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
      <DialogTitle
        sx={{
          p: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: `1px solid ${theme.palette.divider}`,
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          spacing={1.5}
          sx={{ overflow: "hidden" }}
        >
          <Box
            sx={{
              display: "flex",
              p: 1,
              borderRadius: 1,
              bgcolor: (theme) =>
                `color-mix(in srgb, ${theme.palette.primary.main}, transparent 90%)`,
              color: "primary.main",
              flexShrink: 0,
            }}
          >
            <ScienceIcon fontSize="small" />
          </Box>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 600,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            Post Analysis & Verification
          </Typography>
        </Stack>
        <IconButton
          onClick={onClose}
          size="small"
          sx={{ flexShrink: 0, ml: 1 }}
        >
          <CloseRoundedIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent
        sx={{ p: 3, display: "flex", flexDirection: "column", gap: 3 }}
      >
        {isLoading ? (
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              py: 10,
              gap: 2,
            }}
          >
            <CircularProgress size={32} />
            <Typography variant="body2" color="text.secondary">
              Analyzing post content and verifying registries...
            </Typography>
          </Box>
        ) : data ? (
          <>
            {/* Trust Score Section */}
            <Card variant="outlined" sx={{ minHeight: "180px", mt: 2 }}>
              <CardContent sx={{ p: 2, minHeight: "160px" }}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="flex-start"
                  flexWrap="wrap"
                  gap={2}
                  sx={{ mb: 1 }}
                >
                  <Box>
                    <Typography
                      variant="subtitle2"
                      color="text.secondary"
                      fontWeight={600}
                    >
                      TRUST SCORE
                    </Typography>

                    {isAnalysisPending && !insights ? (
                      <Stack
                        direction="row"
                        alignItems="center"
                        spacing={1}
                        sx={{ mt: 1, height: 40 }}
                      >
                        <CircularProgress size={20} thickness={5} />
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          fontWeight={500}
                        >
                          {isRefreshing
                            ? "Recalculating..."
                            : "Analysis in progress..."}
                        </Typography>
                      </Stack>
                    ) : (
                      <Typography
                        variant="h4"
                        fontWeight={800}
                        sx={{
                          display: "flex",
                          alignItems: "baseline",
                          color: (theme) => theme.palette[scoreColor]?.main,
                        }}
                      >
                        {trustScore}
                        <Typography
                          component="span"
                          variant="h6"
                          fontWeight={700}
                          sx={{ ml: 0.5 }}
                        >
                          %
                        </Typography>
                      </Typography>
                    )}
                  </Box>
                  <Chip
                    label={
                      isRefreshing
                        ? "Updating"
                        : data.post?.verificationStatus === "verified"
                        ? "Verified"
                        : data.post?.verificationStatus === "rejected"
                        ? "Rejected"
                        : trustScore >= 50
                        ? "High Trust Score"
                        : insights?.status === "completed" || trustScore > 0
                        ? "Low Confidence"
                        : "Pending"
                    }
                    color={
                      isRefreshing
                        ? "default"
                        : data.post?.verificationStatus === "verified"
                        ? "success"
                        : data.post?.verificationStatus === "rejected"
                        ? "error"
                        : scoreColor
                    }
                    size="small"
                    sx={{ fontWeight: 700, borderRadius: 1, flexShrink: 0 }}
                  />
                </Stack>
                <LinearProgress
                  variant={
                    isAnalysisPending && !insights
                      ? "indeterminate"
                      : "determinate"
                  }
                  value={trustScore}
                  color={scoreColor}
                  sx={{
                    height: 10,
                    borderRadius: 5,
                    mb: 1,
                    width: "100%",
                    bgcolor: (theme) =>
                      `color-mix(in srgb, ${
                        theme.palette[scoreColor]?.main ||
                        theme.palette.grey[300]
                      }, transparent 90%)`,
                  }}
                />
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ fontWeight: 500 }}
                >
                  {isRefreshing
                    ? "Updating analysis with latest data..."
                    : isAnalysisPending && !insights
                    ? "Waiting for AI analysis to complete."
                    : "Overall confidence rating based on metadata analysis and registry checks."}
                </Typography>
              </CardContent>
            </Card>

            {/* Post Information */}
            <Box>
              <Typography
                variant="subtitle2"
                color="text.secondary"
                sx={{
                  mb: 1,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  fontSize: "0.75rem",
                  letterSpacing: "0.5px",
                }}
              >
                Post Content
              </Typography>
              <Card variant="outlined">
                <CardContent sx={{ p: 2 }}>
                  <Typography
                    variant="subtitle1"
                    gutterBottom
                    sx={{ fontWeight: 700, lineHeight: 1.3 }}
                  >
                    {data.post?.title}
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 2, lineHeight: 1.6 }}
                  >
                    {data.post?.description}
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Avatar
                      sx={{
                        width: 24,
                        height: 24,
                        fontSize: "0.75rem",
                        bgcolor: "primary.main",
                      }}
                    >
                      {data.post?.author?.name?.[0]}
                    </Avatar>
                    <Typography variant="caption" fontWeight={700}>
                      {data.post?.author?.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      @{data.post?.author?.username}
                    </Typography>
                  </Stack>
                </CardContent>
              </Card>
            </Box>

            {/* Attached Files */}
            {data.post?.files && data.post.files.length > 0 && (
              <Box>
                <Typography
                  variant="subtitle2"
                  color="text.secondary"
                  sx={{
                    mb: 1,
                    fontWeight: 700,
                    textTransform: "uppercase",
                    fontSize: "0.75rem",
                    letterSpacing: "0.5px",
                  }}
                >
                  Attached Files
                </Typography>
                <Stack spacing={1}>
                  {data.post.files.map((file: any, i: number) => (
                    <Card key={i} variant="outlined">
                      <CardContent sx={{ p: 1.5, "&:last-child": { pb: 1.5 } }}>
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          alignItems="center"
                        >
                          <Stack direction="row" spacing={1.5} alignItems="center">
                             <Box
                                sx={{
                                  display: "flex",
                                  p: 0.5,
                                  borderRadius: 1,
                                  bgcolor: "action.hover",
                                  color: "text.primary",
                                }}
                              >
                                {file.fileType === 'image' ? <Typography variant="caption" fontWeight={700}>IMG</Typography> : 
                                 file.fileType === 'pdf' ? <Typography variant="caption" fontWeight={700}>PDF</Typography> :
                                 <Typography variant="caption" fontWeight={700}>DOC</Typography>}
                              </Box>
                            <Typography variant="body2" fontWeight={600}>
                              {file.fileType.toUpperCase()} Document
                            </Typography>
                          </Stack>
                          <Button
                            size="small"
                            variant="outlined"
                            component="a"
                            href={file.fileUrl}
                            target="_blank"
                            startIcon={<OpenInNewRoundedIcon />}
                            sx={{ textTransform: 'none', borderRadius: 1.5 }}
                          >
                            View
                          </Button>
                        </Stack>
                      </CardContent>
                    </Card>
                  ))}
                </Stack>
              </Box>
            )}

            {/* AI Insights */}
            <Box>
              <Typography
                variant="subtitle2"
                color="text.secondary"
                sx={{
                  mb: 1,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  fontSize: "0.75rem",
                  letterSpacing: "0.5px",
                }}
              >
                AI Verification Insights
              </Typography>
              <Card
                variant="outlined"
                sx={{
                  bgcolor: (theme) =>
                    `color-mix(in srgb, ${theme.palette.background.paper}, transparent 60%)`,
                }}
              >
                <CardContent sx={{ p: 2 }}>
                  <Stack spacing={2}>
                    <Box>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        fontWeight={800}
                        sx={{ letterSpacing: "0.5px" }}
                      >
                        SUMMARY
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{ mt: 0.5, fontWeight: 500 }}
                      >
                        {insights?.summary || "No summary available."}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        fontWeight={800}
                        sx={{ letterSpacing: "0.5px" }}
                      >
                        RELEVANCE POINTS
                      </Typography>
                      <List dense disablePadding sx={{ mt: 0.5 }}>
                        {insights?.insights?.map((point: string, i: number) => (
                          <ListItem key={i} disablePadding sx={{ py: 0.5 }}>
                            <ListItemIcon sx={{ minWidth: 24 }}>
                              <PsychologyIcon
                                sx={{ fontSize: "1rem", color: "primary.main" }}
                              />
                            </ListItemIcon>
                            <ListItemText
                              primary={point}
                              primaryTypographyProps={{
                                variant: "body2",
                                fontWeight: 500,
                              }}
                            />
                          </ListItem>
                        ))}
                      </List>
                    </Box>
                  </Stack>
                </CardContent>
              </Card>
            </Box>

            {/* Registry Verification */}
            {data.post?.type === "research" && (
              <Box>
                <Typography
                  variant="subtitle2"
                  color="text.secondary"
                  sx={{
                    mb: 1,
                    fontWeight: 700,
                    textTransform: "uppercase",
                    fontSize: "0.75rem",
                    letterSpacing: "0.5px",
                  }}
                >
                  Registry Authenticity
                </Typography>
                <Stack spacing={1}>
                  {data.analysis?.map((res: AnalysisResult, idx: number) => (
                    <Card
                      key={idx}
                      variant="outlined"
                      sx={{
                        bgcolor: res.found
                          ? `color-mix(in srgb, ${theme.palette.success.main}, transparent 98%)`
                          : `color-mix(in srgb, ${theme.palette.error.main}, transparent 98%)`,
                        borderColor: res.found
                          ? `color-mix(in srgb, ${theme.palette.success.main}, transparent 90%)`
                          : `color-mix(in srgb, ${theme.palette.error.main}, transparent 90%)`,
                        transition: "all 0.2s ease",
                        "&:hover": {
                          borderColor: res.found
                            ? `color-mix(in srgb, ${theme.palette.success.main}, transparent 70%)`
                            : `color-mix(in srgb, ${theme.palette.error.main}, transparent 70%)`,
                        },
                      }}
                    >
                      <CardContent sx={{ p: 1.5 }}>
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          alignItems="center"
                        >
                          <Stack
                            direction="row"
                            spacing={1.5}
                            alignItems="center"
                          >
                            {res.found ? (
                              <VerifiedUserIcon
                                color="success"
                                fontSize="small"
                              />
                            ) : (
                              <ErrorIcon color="error" fontSize="small" />
                            )}
                            <Box>
                              <Typography variant="body2" fontWeight={700}>
                                {res.source}
                              </Typography>
                              <Typography
                                variant="caption"
                                color="text.secondary"
                                sx={{ display: "block", mt: -0.2 }}
                              >
                                {res.found
                                  ? res.data?.title || "Record confirmed"
                                  : res.error || "No matching record found"}
                              </Typography>
                            </Box>
                          </Stack>
                          {res.found && (res.data?.URL || res.data?.doi) && (
                            <IconButton
                              size="small"
                              component="a"
                              href={
                                res.data.URL ||
                                `https://doi.org/${res.data.doi}`
                              }
                              target="_blank"
                              sx={{ color: "text.secondary" }}
                            >
                              <OpenInNewRoundedIcon sx={{ fontSize: "1rem" }} />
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
          <Box sx={{ py: 4, textAlign: "center" }}>
            <Typography color="error" variant="body2">
              Failed to load analysis data.
            </Typography>
          </Box>
        )}
      </DialogContent>

      <DialogActions
        sx={{ p: 2, borderTop: `1px solid ${theme.palette.divider}`, gap: 1 }}
      >
        <Button
          variant="text"
          size="small"
          startIcon={
            isRefreshing ? (
              <CircularProgress size={16} color="inherit" />
            ) : (
              <RefreshIcon />
            )
          }
          onClick={handleRefresh}
          disabled={isLoading || isRefreshing}
          sx={{ fontWeight: 600, textTransform: "none" }}
        >
          {isRefreshing ? "Analyzing..." : "Re-Analyze"}
        </Button>
        <Box sx={{ flexGrow: 1 }} />
        <Button
          onClick={onClose}
          variant="outlined"
          color="inherit"
          size="small"
          sx={{ fontWeight: 600, textTransform: "none", borderRadius: 1.5 }}
        >
          Close
        </Button>
        {onReject && (
          <Button
            variant="contained"
            color="error"
            size="small"
            onClick={() => setRejectDialogOpen(true)}
            sx={{
              fontWeight: 600,
              boxShadow: "none",
              textTransform: "none",
              borderRadius: 1.5,
            }}
          >
            Reject
          </Button>
        )}
        {onApprove && (
          <Button
            variant="contained"
            color="success"
            size="small"
            onClick={() => {
              if (postId) onApprove(postId);
              onClose();
            }}
            sx={{
              fontWeight: 600,
              boxShadow: "none",
              textTransform: "none",
              borderRadius: 1.5,
            }}
          >
            Approve
          </Button>
        )}
      </DialogActions>

      {/* Rejection Reason Dialog */}
      <MuiDialog
        open={rejectDialogOpen}
        onClose={() => setRejectDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{
            variant: "outlined",
            sx: { 
              borderRadius: 2,
              backgroundImage: "none",
            }
        }}
      >
        <DialogTitle sx={{ borderBottom: 1, borderColor: 'divider', fontWeight: 600 }}>
          Reject Post
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Please provide a reason for rejecting this post. This will be visible to the author.
            </Typography>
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
            <Button onClick={() => setRejectDialogOpen(false)} sx={{ fontWeight: 600 }}>Cancel</Button>
            <Button 
                onClick={handleRejectConfirm} 
                variant="contained" 
                color="error"
                sx={{ fontWeight: 600, boxShadow: 'none' }}
            >
                Confirm Rejection
            </Button>
        </DialogActions>
      </MuiDialog>
    </MuiDialog>
  );
}

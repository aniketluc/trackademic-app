import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CalendarMonthRoundedIcon from "@mui/icons-material/CalendarMonthRounded";
import DeleteIcon from "@mui/icons-material/Delete";
import PlaceRoundedIcon from "@mui/icons-material/PlaceRounded";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import {
  Avatar,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Stack,
  TextField,
} from "@mui/material";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Snackbar from "@mui/material/Snackbar";
import { alpha, useTheme } from "@mui/material/styles";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs, { Dayjs } from "dayjs";
import * as React from "react";
import DashboardLayout from "../dashboard/DashboardLayout";
import api from "../lib/api";

interface Event {
  id: number;
  title: string;
  description: string;
  location: string;
  eventDate: string;
  createdAt: string;
  organizer: {
    id: number;
    username: string;
    name: string;
    image: string | null;
  };
}

function CreateEventDialog({
  open,
  onClose,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const theme = useTheme();
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [location, setLocation] = React.useState("");
  const [date, setDate] = React.useState<Dayjs | null>(null);

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      await api.post("/api/admin/events", data);
    },
    onSuccess: () => {
      onSuccess();
      onClose();
      setTitle("");
      setDescription("");
      setLocation("");
      setDate(null);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) return;
    createMutation.mutate({
      title,
      description,
      location,
      eventDate: date.toISOString(),
    });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        variant: "outlined",
        sx: { borderRadius: 1, backgroundImage: "none" },
      }}
    >
      <DialogTitle sx={{ fontWeight: 700, px: 3, pt: 3 }}>
        Create Trending Event
      </DialogTitle>
      <form onSubmit={handleSubmit}>
        <DialogContent sx={{ px: 3, py: 1 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            New events replace the current trending event immediately.
          </Typography>
          <Stack spacing={2.5}>
            <Box>
              <Typography
                variant="caption"
                sx={{
                  fontWeight: 700,
                  mb: 0.5,
                  display: "block",
                  color: "text.secondary",
                }}
              >
                EVENT TITLE
              </Typography>
              <TextField
                placeholder="Enter title of the event"
                fullWidth
                size="small"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                sx={{
                  "& .MuiInputBase-root": { height: "2.5rem", borderRadius: 1 },
                }}
              />
            </Box>
            <Box>
              <Typography
                variant="caption"
                sx={{
                  fontWeight: 700,
                  mb: 0.5,
                  display: "block",
                  color: "text.secondary",
                }}
              >
                DESCRIPTION
              </Typography>
              <TextField
                placeholder="Brief overview of the event..."
                fullWidth
                multiline
                minRows={4}
                size="small"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                sx={{
                  "& .MuiInputBase-root": {
                    height: "auto",
                    p: 1.5,
                    borderRadius: 1,
                  },
                  "& .MuiInputBase-input": { p: 0 },
                }}
              />
            </Box>
            <Box>
              <Typography
                variant="caption"
                sx={{
                  fontWeight: 700,
                  mb: 0.5,
                  display: "block",
                  color: "text.secondary",
                }}
              >
                LOCATION
              </Typography>
              <TextField
                placeholder="e.g. Auditorium / Virtual"
                fullWidth
                size="small"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                required
                sx={{
                  "& .MuiInputBase-root": { height: "2.5rem", borderRadius: 1 },
                }}
              />
            </Box>
            <Box>
              <Typography
                variant="caption"
                sx={{
                  fontWeight: 700,
                  mb: 0.5,
                  display: "block",
                  color: "text.secondary",
                }}
              >
                DATE
              </Typography>
              <DatePicker
                value={date}
                onChange={(newValue) => setDate(newValue)}
                slotProps={{
                  textField: {
                    size: "small",
                    fullWidth: true,
                    required: true,
                    sx: {
                      "& .MuiInputBase-root": {
                        height: "2.5rem",
                        borderRadius: 1,
                      },
                    },
                  },
                }}
              />
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions
          sx={{ p: 3, borderTop: 1, borderColor: "divider", mt: 2 }}
        >
          <Button
            onClick={onClose}
            color="inherit"
            sx={{ fontWeight: 600, textTransform: "none", borderRadius: 1 }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            color="primary"
            disableElevation
            disabled={createMutation.isPending}
            sx={{
              fontWeight: 700,
              borderRadius: 1,
              textTransform: "none",
              px: 3,
              color: theme.palette.mode === "dark" ? "black" : "white",
            }}
          >
            Publish Event
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

export default function EventsManagement() {
  const theme = useTheme();

  React.useEffect(() => {
    document.title = "Events | Admin | Trackademic";
  }, []);

  const queryClient = useQueryClient();
  const [snackbar, setSnackbar] = React.useState<{
    children: string;
    severity: "success" | "error";
  } | null>(null);
  const [createOpen, setCreateOpen] = React.useState(false);

  const handleCloseSnackbar = () => setSnackbar(null);

  const { data: events, isLoading } = useQuery<Event[]>({
    queryKey: ["admin", "events"],
    queryFn: async () => {
      const response = await api.get("/api/admin/events");
      return response.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (eventId: number) => {
      await api.delete(`/api/admin/events/${eventId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "events"] });
      setSnackbar({ children: "Event removed", severity: "success" });
    },
  });

  const featuredEvent = events?.[0];

  return (
    <DashboardLayout>
      <Box sx={{ width: "100%", maxWidth: "850px" }}>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="flex-end"
          sx={{ mb: 4 }}
        >
          <Box>
            <Typography
              variant="h4"
              sx={{ fontWeight: 700, letterSpacing: "-0.5px" }}
            >
              Events
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Manage the current featured trending event.
            </Typography>
          </Box>
          {featuredEvent && (
            <Button
              variant="contained"
              disableElevation
              size="small"
              startIcon={<AddRoundedIcon />}
              onClick={() => setCreateOpen(true)}
              sx={{
                borderRadius: 1,
                fontWeight: 700,
                textTransform: "none",
                color: theme.palette.mode === "dark" ? "black" : "white",
              }}
            >
              Replace Event
            </Button>
          )}
        </Stack>

        {isLoading ? (
          <Typography variant="body2" color="text.secondary">
            Loading...
          </Typography>
        ) : featuredEvent ? (
          <Card variant="outlined" sx={{ borderRadius: 1, overflow: "hidden" }}>
            <CardContent sx={{ p: 0 }}>
              <Box
                sx={{
                  px: 3,
                  py: 2,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  borderBottom: `1px solid ${theme.palette.divider}`,
                }}
              >
                <Stack direction="row" spacing={1} alignItems="center">
                  <TrendingUpIcon fontSize="small" color="primary" />
                  <Typography
                    variant="subtitle2"
                    sx={{
                      fontWeight: 700,
                      fontSize: "0.75rem",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    Trending Now
                  </Typography>
                </Stack>
                <Tooltip title="Remove Event">
                  <IconButton
                    color="error"
                    size="small"
                    onClick={() => {
                      if (window.confirm("Remove this trending event?")) {
                        deleteMutation.mutate(featuredEvent.id);
                      }
                    }}
                    sx={{ borderRadius: 1 }}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Box>

              <Box sx={{ p: 3 }}>
                <Typography variant="h5" sx={{ fontWeight: 700, mb: 2 }}>
                  {featuredEvent.title}
                </Typography>

                <Typography
                  variant="body1"
                  color="text.secondary"
                  sx={{
                    lineHeight: 1.7,
                    mb: 4,
                    maxWidth: "100%",
                    display: "block",
                    p: 2.5,
                    borderRadius: 1,
                    bgcolor: (theme) => theme.palette.mode === 'dark' ? alpha(theme.palette.divider, 0.1) : alpha(theme.palette.primary.main, 0.02),
                    border: `1px solid ${theme.palette.divider}`,
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word",
                    minHeight: "80px",
                  }}
                >
                  {featuredEvent.description || "No description available"}
                </Typography>

                <Stack direction="row" spacing={4} sx={{ mb: 3 }}>
                  <Stack spacing={0.5}>
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: 700,
                        color: "text.disabled",
                        letterSpacing: "0.5px",
                      }}
                    >
                      SCHEDULED DATE
                    </Typography>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <CalendarMonthRoundedIcon
                        sx={{ fontSize: "1rem", color: "text.secondary" }}
                      />
                      <Typography variant="body2" fontWeight={600}>
                        {dayjs(featuredEvent.eventDate).format("MMMM D, YYYY")}
                      </Typography>
                    </Stack>
                  </Stack>
                  <Stack spacing={0.5}>
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: 700,
                        color: "text.disabled",
                        letterSpacing: "0.5px",
                      }}
                    >
                      LOCATION
                    </Typography>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <PlaceRoundedIcon
                        sx={{ fontSize: "1rem", color: "text.secondary" }}
                      />
                      <Typography variant="body2" fontWeight={600}>
                        {featuredEvent.location}
                      </Typography>
                    </Stack>
                  </Stack>
                </Stack>

                <Divider sx={{ mb: 2.5 }} />

                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                >
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Avatar
                      src={featuredEvent.organizer?.image || undefined}
                      sx={{ width: 32, height: 32, fontSize: "0.8rem" }}
                    >
                      {featuredEvent.organizer?.name?.[0]}
                    </Avatar>
                    <Box>
                      <Typography
                        variant="caption"
                        sx={{
                          fontWeight: 700,
                          color: "text.secondary",
                          display: "block",
                          lineHeight: 1,
                        }}
                      >
                        ORGANIZER
                      </Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {featuredEvent.organizer?.name}
                      </Typography>
                    </Box>
                  </Stack>

                  <Button
                    variant="outlined"
                    size="small"
                    onClick={() => setCreateOpen(true)}
                    sx={{
                      borderRadius: 1,
                      fontWeight: 700,
                      textTransform: "none",
                    }}
                  >
                    Replace with New Event
                  </Button>
                </Stack>
              </Box>
            </CardContent>
          </Card>
        ) : (
          <Card
            variant="outlined"
            sx={{
              borderRadius: 1,
              borderStyle: "dashed",
              bgcolor: alpha(theme.palette.background.paper, 0.2),
            }}
          >
            <CardContent sx={{ p: 6, textAlign: "center" }}>
              <Typography variant="h6" fontWeight={700} gutterBottom>
                No active event
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Publish a trending event to show it on the explore page.
              </Typography>
              <Button
                variant="contained"
                disableElevation
                size="small"
                startIcon={<AddRoundedIcon />}
                onClick={() => setCreateOpen(true)}
                sx={{
                  borderRadius: 1,
                  fontWeight: 700,
                  textTransform: "none",
                  color: theme.palette.mode === "dark" ? "black" : "white",
                }}
              >
                Create Trending Event
              </Button>
            </CardContent>
          </Card>
        )}
      </Box>

      <CreateEventDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["admin", "events"] });
          setSnackbar({ children: "Event published", severity: "success" });
        }}
      />

      {snackbar && (
        <Snackbar
          open
          anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
          onClose={handleCloseSnackbar}
          autoHideDuration={4000}
        >
          <Alert
            severity={snackbar.severity}
            sx={{ width: "100%", borderRadius: 1 }}
          >
            {snackbar.children}
          </Alert>
        </Snackbar>
      )}
    </DashboardLayout>
  );
}

import React, { useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  Typography,
  Button,
  Chip,
  Grid,
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
  Snackbar,
  CircularProgress,
  Stack,
  Divider,
  IconButton,
  Tooltip,
  Container,
} from '@mui/material';
import {
  Build as BuildIcon,
  PauseCircleOutline as PauseIcon,
  PlayCircleOutline as ResumeIcon,
  DeleteOutline as DeleteIcon,
  MeetingRoom as MeetingRoomIcon,
} from '@mui/icons-material';
import api from '../../../../api/client.js';

export default function AdminRoomMaintenance() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  // Pause Booking Dialog state
  const [pauseDialogOpen, setPauseDialogOpen] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [pauseForm, setPauseForm] = useState({
    start_date: new Date().toISOString().split('T')[0],
    end_date: new Date().toISOString().split('T')[0],
    start_time: '09:00',
    end_time: '18:00',
    reason: '',
  });

  // Maintenance Reason Dialog state
  const [maintDialogOpen, setMaintDialogOpen] = useState(false);
  const [maintRoom, setMaintRoom] = useState(null);
  const [maintReason, setMaintReason] = useState('');

  const QUICK_MAINT_REASONS = [
    'Electrical Repair',
    'AC / HVAC Repair',
    'Projector / AV Issue',
    'Furniture / Cleaning',
    'Network / Wi-Fi',
  ];

  const fetchRooms = async () => {
    try {
      setLoading(true);
      const res = await api.get('/booking/rooms');
      setRooms(res.data?.data || []);
    } catch (err) {
      setSnackbar({
        open: true,
        message: err.response?.data?.error || 'Failed to load rooms',
        severity: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  const handleToggleMaintenance = async (room) => {
    if (room.status !== 'under_maintenance') {
      setMaintRoom(room);
      setMaintReason('');
      setMaintDialogOpen(true);
      return;
    }
    try {
      setSaving(true);
      await api.patch(`/booking/rooms/${room.id}/maintenance`, { status: 'available' });
      setSnackbar({
        open: true,
        message: `${room.name} marked as available`,
        severity: 'success',
      });
      fetchRooms();
    } catch (err) {
      setSnackbar({
        open: true,
        message: err.response?.data?.error || err.response?.data?.message || 'Failed to update room status',
        severity: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmMaintenance = async () => {
    if (!maintRoom) return;
    if (!maintReason.trim()) {
      setSnackbar({ open: true, message: 'Please enter a maintenance purpose / comment', severity: 'error' });
      return;
    }
    try {
      setSaving(true);
      await api.patch(`/booking/rooms/${maintRoom.id}/maintenance`, {
        status: 'under_maintenance',
        maintenanceReason: maintReason.trim(),
      });
      setMaintDialogOpen(false);
      setSnackbar({
        open: true,
        message: `${maintRoom.name} put under maintenance (${maintReason.trim()})`,
        severity: 'success',
      });
      fetchRooms();
    } catch (err) {
      setSnackbar({
        open: true,
        message: err.response?.data?.error || err.response?.data?.message || 'Failed to update room status',
        severity: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const openPauseDialog = (room) => {
    const today = new Date().toISOString().split('T')[0];
    setSelectedRoom(room);
    setPauseForm({
      start_date: today,
      end_date: today,
      start_time: '09:00',
      end_time: '18:00',
      reason: '',
    });
    setPauseDialogOpen(true);
  };

  const handleAddPauseWindow = async () => {
    if (!selectedRoom || !pauseForm.start_date) return;
    if (pauseForm.end_date && pauseForm.end_date < pauseForm.start_date) {
      setSnackbar({ open: true, message: 'End date must be on or after start date', severity: 'error' });
      return;
    }
    try {
      setSaving(true);
      await api.patch(`/booking/rooms/${selectedRoom.id}/maintenance`, {
        maintenanceWindow: pauseForm,
      });
      setPauseDialogOpen(false);
      setSnackbar({
        open: true,
        message: `Booking paused for ${selectedRoom.name} (${pauseForm.start_date} to ${pauseForm.end_date})`,
        severity: 'success',
      });
      fetchRooms();
    } catch (err) {
      setSnackbar({
        open: true,
        message: err.response?.data?.error || err.response?.data?.message || 'Failed to pause bookings',
        severity: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveWindow = async (roomId, windowId) => {
    try {
      setSaving(true);
      await api.delete(`/booking/rooms/${roomId}/maintenance/${windowId}`);
      setSnackbar({ open: true, message: 'Pause window removed — bookings resumed', severity: 'success' });
      fetchRooms();
    } catch (err) {
      setSnackbar({
        open: true,
        message: err.response?.data?.error || err.response?.data?.message || 'Failed to remove pause window',
        severity: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const statusColor = (s) => {
    if (s === 'available') return 'success';
    if (s === 'under_maintenance') return 'warning';
    return 'default';
  };

  return (
    <Container maxWidth="xl" disableGutters sx={{ pt: 0, pb: 2 }}>
      <Box sx={{ mb: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, fontSize: { xs: '1.05rem', sm: '1.15rem' }, display: 'flex', alignItems: 'center', gap: 1 }}>
          <BuildIcon color="primary" sx={{ fontSize: 22 }} /> Room Maintenance &amp; Booking Pause
        </Typography>
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : (
        <Grid container spacing={2}>
          {rooms.map((room) => {
            const windows = Array.isArray(room.booking_availability?.maintenance_windows)
              ? room.booking_availability.maintenance_windows
              : [];
            const isMaint = room.status === 'under_maintenance';

            return (
              <Grid item xs={12} sm={6} lg={4} key={room.id} sx={{ display: 'flex' }}>
                <Card elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, width: '100%', display: 'flex', flexDirection: 'column' }}>
                  <CardHeader
                    avatar={<MeetingRoomIcon color="primary" />}
                    title={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                          {room.name}
                        </Typography>
                        <Chip
                          label={room.status?.replace(/_/g, ' ').toUpperCase()}
                          color={statusColor(room.status)}
                          size="small"
                          sx={{ fontWeight: 700, fontSize: '0.7rem' }}
                        />
                      </Box>
                    }
                    subheader={`Room #${room.room_number} • ${room.location || room.building} • Capacity ${room.capacity}`}
                  />
                  <Divider />
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Stack direction="row" spacing={1} sx={{ mb: 1.5, flexWrap: 'wrap', gap: 1 }}>
                      <Button
                        size="small"
                        variant="contained"
                        color="primary"
                        startIcon={<PauseIcon />}
                        onClick={() => openPauseDialog(room)}
                        disabled={saving}
                        sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 1.5, flex: '1 1 auto' }}
                      >
                        Pause Booking
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        color={isMaint ? 'success' : 'error'}
                        startIcon={isMaint ? <ResumeIcon /> : <BuildIcon />}
                        onClick={() => handleToggleMaintenance(room)}
                        disabled={saving}
                        sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 1.5, flex: '1 1 auto' }}
                      >
                        {isMaint ? 'Mark Available' : 'Maintenance'}
                      </Button>
                    </Stack>

                    {isMaint && room.booking_availability?.maintenance_reason && (
                      <Alert severity="error" sx={{ mb: 1.5, py: 0.25 }}>
                        <Typography variant="caption" sx={{ fontWeight: 700 }}>
                          Purpose: {room.booking_availability.maintenance_reason}
                        </Typography>
                      </Alert>
                    )}

                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', display: 'block', mb: 1 }}>
                      Scheduled Pause / Maintenance Windows ({windows.length})
                    </Typography>

                    {windows.length === 0 ? (
                      <Typography variant="body2" color="text.secondary">
                        No scheduled booking pauses. Room accepts bookings normally.
                      </Typography>
                    ) : (
                      <Stack spacing={1}>
                        {windows.map((w) => (
                          <Paper
                            key={w.id}
                            variant="outlined"
                            sx={{ p: 1.25, borderRadius: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}
                          >
                            <Box>
                              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                                {w.start_date === w.end_date ? w.start_date : `${w.start_date} → ${w.end_date}`} ({w.start_time} – {w.end_time})
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {w.reason || 'Maintenance'} {w.paused_by ? `• by ${w.paused_by}` : ''}
                              </Typography>
                            </Box>
                            <Tooltip title="Resume Bookings (Remove Window)">
                              <IconButton size="small" color="error" onClick={() => handleRemoveWindow(room.id, w.id)} disabled={saving}>
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </Paper>
                        ))}
                      </Stack>
                    )}
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}

      {/* Pause Booking Dialog */}
      <Dialog open={pauseDialogOpen} onClose={() => setPauseDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>
          Pause Booking — {selectedRoom?.name}
        </DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Bookings for this room will be blocked and hidden from availability searches during the selected date &amp; time window.
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                label="From Date"
                type="date"
                value={pauseForm.start_date}
                onChange={(e) => setPauseForm((p) => ({ ...p, start_date: e.target.value }))}
                fullWidth
                size="small"
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="To Date"
                type="date"
                value={pauseForm.end_date}
                onChange={(e) => setPauseForm((p) => ({ ...p, end_date: e.target.value }))}
                fullWidth
                size="small"
                inputProps={{ min: pauseForm.start_date }}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="From Time"
                type="time"
                value={pauseForm.start_time}
                onChange={(e) => setPauseForm((p) => ({ ...p, start_time: e.target.value }))}
                fullWidth
                size="small"
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="To Time"
                type="time"
                value={pauseForm.end_time}
                onChange={(e) => setPauseForm((p) => ({ ...p, end_time: e.target.value }))}
                fullWidth
                size="small"
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Reason / Maintenance Note"
                value={pauseForm.reason}
                onChange={(e) => setPauseForm((p) => ({ ...p, reason: e.target.value }))}
                fullWidth
                size="small"
                multiline
                rows={2}
                placeholder="e.g., AC maintenance, projector upgrade, or VIP event hold..."
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setPauseDialogOpen(false)} sx={{ textTransform: 'none' }}>Cancel</Button>
          <Button
            variant="contained"
            color="primary"
            onClick={handleAddPauseWindow}
            disabled={saving || !pauseForm.start_date}
            sx={{ textTransform: 'none', fontWeight: 700 }}
          >
            {saving ? 'Saving...' : 'Pause Bookings'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Maintenance Reason Dialog */}
      <Dialog open={maintDialogOpen} onClose={() => setMaintDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>
          Put Room Under Maintenance — {maintRoom?.name}
        </DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            Select or enter the maintenance purpose (e.g., Electrical Repair, AC Repair). Bookings will be paused until marked available.
          </Typography>
          <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', mb: 2 }}>
            {QUICK_MAINT_REASONS.map((r) => (
              <Chip
                key={r}
                label={r}
                size="small"
                clickable
                color={maintReason === r ? 'primary' : 'default'}
                variant={maintReason === r ? 'filled' : 'outlined'}
                onClick={() => setMaintReason(r)}
              />
            ))}
          </Box>
          <TextField
            label="Maintenance Purpose / Comment *"
            value={maintReason}
            onChange={(e) => setMaintReason(e.target.value)}
            fullWidth
            size="small"
            multiline
            rows={2}
            placeholder="e.g., Electrical wiring repair, AC servicing..."
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setMaintDialogOpen(false)} sx={{ textTransform: 'none' }}>Cancel</Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleConfirmMaintenance}
            disabled={saving || !maintReason.trim()}
            sx={{ textTransform: 'none', fontWeight: 700 }}
          >
            {saving ? 'Saving...' : 'Confirm Maintenance'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
      >
        <Alert severity={snackbar.severity}>{snackbar.message}</Alert>
      </Snackbar>
    </Container>
  );
}

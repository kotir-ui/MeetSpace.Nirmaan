import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Stack,
  Typography,
  Box,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableRow,
  Alert,
  CircularProgress,
  TextField,
} from '@mui/material';
import api from '../../../../api/client.js';
import { useAuth } from '../../../../context/AuthContext.jsx';
import BookingStatusChip from './BookingStatusChip.jsx';

const BookingDetailsModal = ({ open, booking, onClose, onUpdate }) => {
  const { user, hasPermission } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  if (!booking) return null;

  const userRole = user?.role?.name || user?.role || '';
  const bookingDeptId = booking.department_id || booking.organizer?.department_id;
  const canCancel =
    ['pending_department_head', 'pending_hr', 'confirmed'].includes(booking.status) &&
    hasPermission('Bookings:Cancel') &&
    (['Super Admin', 'Admin', 'Portal Admin'].includes(userRole) ||
      Number(booking.organizer_id) === Number(user?.id) ||
      (['Manager', 'Department Head', 'Department Manager'].includes(userRole) &&
        bookingDeptId &&
        Number(bookingDeptId) === Number(user?.department_id)));

  const handleCancel = async () => {
    try {
      setCancelling(true);
      setError(null);
      await api.delete(`/booking/bookings/${booking.id}`, {
        data: { reason: cancelReason || 'Cancelled by user' },
      });
      setCancelling(false);
      setConfirmCancel(false);
      setCancelReason('');
      onUpdate?.();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || 'Failed to cancel booking');
      setCancelling(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'confirmed':
        return 'success';
      case 'rejected':
        return 'error';
      case 'pending_department_head':
      case 'pending_hr':
        return 'warning';
      case 'cancelled':
        return 'default';
      default:
        return 'info';
    }
  };

  const getStatusLabel = (status) => {
    return status.replace(/_/g, ' ').toUpperCase();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ fontWeight: 700, fontSize: 20 }}>
        Meeting Details
      </DialogTitle>

      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Stack spacing={2} sx={{ mt: 1 }}>
          {/* Title */}
          <Box>
            <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 600 }}>
              MEETING TITLE
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 700, mt: 0.5 }}>
              {booking.title}
            </Typography>
          </Box>

          {/* Status */}
          <Box>
            <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 600 }}>
              STATUS
            </Typography>
            <Box sx={{ mt: 0.5 }}>
              <BookingStatusChip booking={booking} size="medium" />
            </Box>
          </Box>

          {/* Details Table */}
          <TableContainer>
            <Table size="small">
              <TableBody>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600, width: '40%' }}>Date</TableCell>
                  <TableCell>
                    {new Date(booking.meeting_date).toLocaleDateString('en-US', {
                      weekday: 'long',
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>Time</TableCell>
                  <TableCell>
                    {booking.start_time} - {booking.end_time}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>Room</TableCell>
                  <TableCell>
                    {booking.room?.name} (Floor {booking.room?.floor})
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>Capacity</TableCell>
                  <TableCell>{booking.room?.capacity} people</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>Employee / Requester</TableCell>
                  <TableCell>
                    {booking.organizer?.name || 'User'}
                    {booking.organizer?.email && <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary' }}>{booking.organizer.email}</Typography>}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>Department</TableCell>
                  <TableCell>{booking.department?.name || 'General'}</TableCell>
                </TableRow>
                {booking.department?.head && (
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600 }}>Department Head</TableCell>
                    <TableCell>{booking.department.head.name || booking.department.head.email}</TableCell>
                  </TableRow>
                )}
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>Meeting Type</TableCell>
                  <TableCell>{booking.meeting_type?.replace(/_/g, ' ')}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>Participants</TableCell>
                  <TableCell>
                    {booking.participants_count}
                    {booking.is_external_meeting && ` (+${booking.external_participants_count} external)`}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </TableContainer>

          {/* Purpose */}
          {booking.purpose && (
            <Box>
              <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 600 }}>
                PURPOSE
              </Typography>
              <Typography variant="body2" sx={{ mt: 0.5 }}>
                {booking.purpose}
              </Typography>
            </Box>
          )}

          {/* Facilities */}
          {booking.required_facilities && booking.required_facilities.length > 0 && (
            <Box>
              <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 600 }}>
                REQUIRED FACILITIES
              </Typography>
              <Box sx={{ mt: 0.5, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                {booking.required_facilities.map((facility) => (
                  <Chip
                    key={facility}
                    label={facility.replace(/_/g, ' ')}
                    size="small"
                    variant="outlined"
                  />
                ))}
              </Box>
            </Box>
          )}

          {/* Additional Notes */}
          {booking.additional_notes && (
            <Box>
              <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 600 }}>
                ADDITIONAL NOTES
              </Typography>
              <Typography variant="body2" sx={{ mt: 0.5 }}>
                {booking.additional_notes}
              </Typography>
            </Box>
          )}

          {/* Participants */}
          {booking.participants && booking.participants.length > 0 && (
            <Box>
              <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 600 }}>
                PARTICIPANTS ({booking.participants.length})
              </Typography>
              <Box sx={{ mt: 0.5, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                {booking.participants.map((p) => (
                  <Chip
                    key={p.id}
                    label={p.participant?.name}
                    size="small"
                    variant={p.is_required ? 'filled' : 'outlined'}
                  />
                ))}
              </Box>
            </Box>
          )}
          {/* Cancellation Reason Prompt */}
          {confirmCancel && (
            <Box sx={{ mt: 1, p: 1.5, borderRadius: 1.5, border: '1px solid', borderColor: 'error.light', bgcolor: 'action.hover' }}>
              <Typography variant="body2" sx={{ fontWeight: 600, mb: 1, color: 'error.main' }}>
                Confirm Booking Cancellation
              </Typography>
              <TextField
                label="Cancellation Reason (optional)"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                fullWidth
                size="small"
                multiline
                rows={2}
                placeholder="Enter reason for cancelling..."
              />
            </Box>
          )}
        </Stack>
      </DialogContent>

      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose}>Close</Button>
        {canCancel && !confirmCancel && (
          <Button
            onClick={() => setConfirmCancel(true)}
            color="error"
            variant="outlined"
            disabled={cancelling || loading}
          >
            Cancel Booking
          </Button>
        )}
        {canCancel && confirmCancel && (
          <>
            <Button onClick={() => setConfirmCancel(false)} disabled={cancelling}>
              Keep Booking
            </Button>
            <Button
              onClick={handleCancel}
              color="error"
              variant="contained"
              disabled={cancelling || loading}
              startIcon={cancelling ? <CircularProgress size={20} /> : undefined}
            >
              {cancelling ? 'Cancelling...' : 'Confirm Cancellation'}
            </Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default BookingDetailsModal;

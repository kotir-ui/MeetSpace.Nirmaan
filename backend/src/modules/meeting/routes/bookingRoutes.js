import express from 'express';
import * as bookingController from '../controllers/bookingController.js';
import * as approvalController from '../controllers/approvalController.js';
import * as roomController from '../controllers/roomController.js';
import * as notificationController from '../controllers/bookingNotificationController.js';
import { authenticate } from '../../../middleware/auth.js';
import { requirePermission } from '../../../middleware/authorization.js';

const router = express.Router();

// ===== BOOKINGS =====
// Get all bookings (with role-based filtering)
router.get('/bookings', authenticate, bookingController.getBookings);

// Check room availability
router.get('/bookings/availability', authenticate, bookingController.checkAvailability);

// Get dashboard summary
router.get('/dashboard-summary', authenticate, bookingController.getDashboardSummary);

// Create booking
router.post('/bookings', authenticate, requirePermission('Bookings', 'Create'), bookingController.createBooking);

// Get booking details
router.get('/bookings/:id', authenticate, bookingController.getBookingDetails);

// Update booking
router.put('/bookings/:id', authenticate, requirePermission('Bookings', 'Edit'), bookingController.updateBooking);

// Cancel booking
router.delete('/bookings/:id', authenticate, requirePermission('Bookings', 'Cancel'), bookingController.cancelBooking);

// Extend booking time
router.post('/bookings/:id/extend', authenticate, bookingController.extendBooking);

// ===== ROOMS =====
// Public room count
router.get('/rooms/public-count', roomController.getPublicRoomCount);

// Public rooms list
router.get('/rooms/public', roomController.getPublicRooms);

// Available alternate rooms (MUST come before :id routes)
router.get('/rooms/available-alternates', authenticate, roomController.getAvailableAlternates);

// Room statistics (MUST come before :id routes)
router.get('/rooms/stats', authenticate, roomController.getRoomStats);

// Get all rooms
router.get('/rooms', authenticate, roomController.getAllRooms);

// Get room schedule (MUST come before :id route)
router.get('/rooms/:id/schedule', authenticate, roomController.getRoomSchedule);

// Get room details
router.get('/rooms/:id', authenticate, roomController.getRoomDetails);

// Create room (permission-guarded)
router.post('/rooms', authenticate, requirePermission('MeetingRooms', 'Create'), roomController.createRoom);

// Update room (permission-guarded)
router.put('/rooms/:id', authenticate, requirePermission('MeetingRooms', 'Edit'), roomController.updateRoom);

// Delete room (permission-guarded)
router.delete('/rooms/:id', authenticate, requirePermission('MeetingRooms', 'Delete'), roomController.deleteRoom);

// Room maintenance & pause-booking controls
router.patch('/rooms/:id/maintenance', authenticate, requirePermission('MeetingRooms', 'Maintenance'), roomController.updateRoomMaintenance);
router.delete('/rooms/:id/maintenance/:windowId', authenticate, requirePermission('MeetingRooms', 'Maintenance'), roomController.removeMaintenanceWindow);

// ===== APPROVALS =====
// Get pending approvals for current user
router.get('/approvals/pending', authenticate, approvalController.getPendingApprovals);

// Get approval dashboard
router.get('/approvals/dashboard', authenticate, approvalController.getApprovalDashboard);

// Get approval statistics
router.get('/approvals/stats', authenticate, approvalController.getApprovalStats);

// Get approval history for a booking
router.get('/approvals/history/:bookingId', authenticate, approvalController.getApprovalHistory);

// Approve booking
router.post('/approvals/:id/approve', authenticate, requirePermission('Approvals', 'Approve'), approvalController.approveBooking);

// Reject booking
router.post('/approvals/:id/reject', authenticate, requirePermission('Approvals', 'Reject'), approvalController.rejectBooking);

// ===== NOTIFICATIONS =====
// Get unread count (MUST come before :id routes)
router.get('/notifications/unread-count', authenticate, notificationController.getUnreadCount);

// Get notification statistics (MUST come before :id routes)
router.get('/notifications/stats', authenticate, notificationController.getNotificationStats);

// Get user notifications
router.get('/notifications', authenticate, notificationController.getUserNotifications);

// Mark all as read (MUST come before :id routes)
router.put('/notifications/read-all', authenticate, notificationController.markAllAsRead);

// Mark notification as read
router.put('/notifications/:id/read', authenticate, notificationController.markAsRead);

// Delete notification
router.delete('/notifications/:id', authenticate, notificationController.deleteNotification);

// Delete all notifications
router.delete('/notifications', authenticate, notificationController.deleteAllNotifications);

// Send test email
router.post('/notifications/send-test-email', authenticate, notificationController.sendTestEmailNotification);

export default router;


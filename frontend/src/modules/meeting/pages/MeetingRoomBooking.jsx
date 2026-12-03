import React from 'react';
import { Container } from '@mui/material';
import BookingDashboard from '../components/booking/BookingDashboard';
import MyBookings from '../components/booking/MyBookings';
import BookingCalendarTab from '../components/booking/BookingCalendarTab';
import AdminManagementPanel from '../components/admin/AdminManagementPanel';
import RoomOperationsPanel from '../components/admin/RoomOperationsPanel';
import RoomUtilizationReports from '../components/reports/RoomUtilizationReports';
import { useAuth } from '../../../context/AuthContext.jsx';

export default function MeetingRoomBooking({ view = 'dashboard' }) {
  const { isSuperAdmin, hasPermission } = useAuth();
  const canRoomOps =
    isSuperAdmin ||
    hasPermission('Approvals:View') ||
    hasPermission('MeetingRooms:Create') ||
    hasPermission('MeetingRooms:Edit') ||
    hasPermission('MeetingRooms:Maintenance');
  const canAdminControl =
    isSuperAdmin ||
    hasPermission('Users:View') ||
    hasPermission('Departments:View') ||
    hasPermission('RolesPermissions:View');
  const canReports = isSuperAdmin || hasPermission('Reports:View');

  return (
    <Container maxWidth="xl" disableGutters>
      {view === 'dashboard' && <BookingDashboard />}
      {view === 'book' && <BookingCalendarTab />}
      {view === 'my-bookings' && <MyBookings />}
      {canRoomOps && view === 'operations' && <RoomOperationsPanel />}
      {canReports && view === 'reports' && <RoomUtilizationReports />}
      {canAdminControl && view === 'admin' && <AdminManagementPanel />}
    </Container>
  );
}


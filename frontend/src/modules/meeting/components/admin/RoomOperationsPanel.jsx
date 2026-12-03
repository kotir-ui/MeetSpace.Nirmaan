import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Tabs,
  Tab,
  Paper,
  Typography,
} from '@mui/material';
import {
  AssignmentTurnedIn as ApprovalsIcon,
  MeetingRoom as MeetingRoomIcon,
  Build as BuildIcon,
  RoomPreferences as RoomPreferencesIcon,
} from '@mui/icons-material';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../../../context/AuthContext.jsx';
import AdminApprovalsManagement from './AdminApprovalsManagement';
import AdminRoomsManagement from './AdminRoomsManagement';
import AdminRoomMaintenance from './AdminRoomMaintenance';

export default function RoomOperationsPanel({ defaultTab = 0 }) {
  const { isSuperAdmin, hasPermission } = useAuth();
  const location = useLocation();

  const tabs = [];
  if (isSuperAdmin || hasPermission('Approvals:View')) {
    tabs.push({ key: 'approvals', label: 'Booking Approvals', icon: <ApprovalsIcon sx={{ fontSize: 19, color: '#0284C7' }} />, content: <AdminApprovalsManagement /> });
  }
  if (isSuperAdmin || hasPermission('MeetingRooms:Create') || hasPermission('MeetingRooms:Edit') || hasPermission('MeetingRooms:Delete')) {
    tabs.push({ key: 'rooms', label: 'Meeting Rooms', icon: <MeetingRoomIcon sx={{ fontSize: 19, color: '#4F46E5' }} />, content: <AdminRoomsManagement /> });
  }
  if (isSuperAdmin || hasPermission('MeetingRooms:Maintenance')) {
    tabs.push({ key: 'maintenance', label: 'Room Maintenance', icon: <BuildIcon sx={{ fontSize: 19, color: '#EA580C' }} />, content: <AdminRoomMaintenance /> });
  }

  const [value, setValue] = useState(defaultTab);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tabParam = params.get('tab');
    const path = location.pathname;
    let targetKey = tabParam;
    if (!targetKey) {
      if (path.endsWith('/approvals')) targetKey = 'approvals';
      else if (path.endsWith('/rooms')) targetKey = 'rooms';
      else if (path.endsWith('/maintenance')) targetKey = 'maintenance';
    }
    if (targetKey) {
      const idx = tabs.findIndex((t) => t.key === targetKey);
      if (idx >= 0) setValue(idx);
    }
  }, [location.pathname, location.search]);

  const safeValue = value < tabs.length ? value : 0;

  return (
    <Container maxWidth="xl" disableGutters sx={{ pt: 0, pb: 2 }}>
      <Box sx={{ mb: 1.25 }}>
        <Typography
          variant="h6"
          sx={{
            fontWeight: 700,
            fontSize: { xs: '1.05rem', sm: '1.15rem' },
            color: 'text.primary',
            display: 'flex',
            alignItems: 'center',
            gap: 1,
          }}
        >
          <RoomPreferencesIcon color="primary" sx={{ fontSize: 22 }} /> Room Operations
        </Typography>
      </Box>

      <Paper
        elevation={0}
        sx={{
          borderRadius: 2,
          border: '1px solid',
          borderColor: 'divider',
          overflow: 'hidden',
        }}
      >
        <Box sx={{ borderBottom: 1, borderColor: 'divider', px: 2, pt: 0.5, bgcolor: 'background.paper' }}>
          <Tabs
            value={safeValue}
            onChange={(e, next) => setValue(next)}
            variant="scrollable"
            scrollButtons="auto"
            sx={{
              '& .MuiTab-root': {
                textTransform: 'none',
                fontSize: '0.9rem',
                fontWeight: 600,
                minHeight: 46,
                px: 2,
              },
            }}
          >
            {tabs.map((t) => (
              <Tab key={t.key} icon={t.icon} iconPosition="start" label={t.label} />
            ))}
          </Tabs>
        </Box>

        <Box sx={{ p: { xs: 1.5, sm: 2 } }}>
          {tabs[safeValue]?.content}
        </Box>
      </Paper>
    </Container>
  );
}

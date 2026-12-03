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
  People as PeopleIcon,
  CorporateFare as CorporateFareIcon,
  Security as SecurityIcon,
  Email as EmailIcon,
} from '@mui/icons-material';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../../../context/AuthContext.jsx';
import AdminUsersManagement from './AdminUsersManagement';
import AdminDepartmentsManagement from './AdminDepartmentsManagement';
import AdminRolesPermissions from './AdminRolesPermissions';
import AdminEmailSettings from './AdminEmailSettings';

function TabPanel(props) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`admin-tabpanel-${index}`}
      aria-labelledby={`admin-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ pt: 1.25 }}>{children}</Box>}
    </div>
  );
}

export default function AdminManagementPanel({ defaultTab = 0 }) {
  const { isSuperAdmin, hasPermission } = useAuth();
  const location = useLocation();

  const tabs = [];
  if (isSuperAdmin || hasPermission('Users:View')) {
    tabs.push({ key: 'users', label: 'Users & Roles', icon: <PeopleIcon sx={{ fontSize: 20, color: '#7C3AED' }} />, content: <AdminUsersManagement /> });
  }
  if (isSuperAdmin || hasPermission('Departments:View')) {
    tabs.push({ key: 'departments', label: 'Departments', icon: <CorporateFareIcon sx={{ fontSize: 20, color: '#0D9488' }} />, content: <AdminDepartmentsManagement /> });
  }
  if (isSuperAdmin) {
    tabs.push({ key: 'rbac', label: 'Roles & Permissions', icon: <SecurityIcon sx={{ fontSize: 20, color: '#16A34A' }} />, content: <AdminRolesPermissions /> });
  }
  if (isSuperAdmin || hasPermission('Settings:View') || hasPermission('Settings:Edit')) {
    tabs.push({ key: 'emails', label: 'Email Controls', icon: <EmailIcon sx={{ fontSize: 20, color: '#0284C7' }} />, content: <AdminEmailSettings /> });
  }

  const [value, setValue] = useState(defaultTab);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tabParam = params.get('tab');
    if (tabParam) {
      const idx = tabs.findIndex((t) => t.key === tabParam);
      if (idx >= 0) setValue(idx);
    }
  }, [location.search, isSuperAdmin]);

  const safeValue = value < tabs.length ? value : 0;

  return (
    <Container maxWidth="xl" disableGutters sx={{ pt: 0, pb: 2 }}>
      <Box sx={{ mb: 1.25 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, fontSize: { xs: '1.05rem', sm: '1.15rem' }, color: 'text.primary' }}>
          Admin Control Center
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
        <Box sx={{ borderBottom: 1, borderColor: 'divider', px: 2, pt: 1, bgcolor: 'background.paper' }}>
          <Tabs
            value={safeValue}
            onChange={(e, next) => setValue(next)}
            aria-label="admin management tabs"
            sx={{
              '& .MuiTab-root': {
                textTransform: 'none',
                fontSize: '0.95rem',
                fontWeight: 600,
                minHeight: 48,
                px: 2.5,
              },
            }}
          >
            {tabs.map((t, idx) => (
              <Tab key={t.key} icon={t.icon} iconPosition="start" label={t.label} id={`admin-tab-${idx}`} />
            ))}
          </Tabs>
        </Box>

        <Box sx={{ p: { xs: 1.5, sm: 2.5 } }}>
          {tabs[safeValue]?.content}
        </Box>
      </Paper>
    </Container>
  );
}


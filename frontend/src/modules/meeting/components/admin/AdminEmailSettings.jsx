import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Switch,
  Stack,
  Divider,
  TextField,
  Button,
  Alert,
  CircularProgress,
  Chip,
  Grid,
} from '@mui/material';
import {
  Email as EmailIcon,
  Send as SendIcon,
  Person as PersonIcon,
  SupervisorAccount as ManagerIcon,
  AdminPanelSettings as AdminIcon,
  NotificationsActive as MasterEmailIcon,
} from '@mui/icons-material';
import api from '../../../../api/client.js';
import { useAuth } from '../../../../context/AuthContext.jsx';

const EMAIL_TOGGLES = [
  {
    key: 'email_notify_organizer',
    title: 'Booked User (Organizer) Emails',
    description:
      'Send booking request confirmations, approval/rejection updates, cancellation notices, and meeting extension alerts to the user who booked the room.',
    icon: PersonIcon,
    color: '#4F46E5',
    bg: '#EEF2FF',
  },
  {
    key: 'email_notify_manager',
    title: 'Manager (Department Head) Emails',
    description:
      'Send new booking request alerts, room allocation notifications, and cancellation updates to the requester’s reporting Manager.',
    icon: ManagerIcon,
    color: '#0D9488',
    bg: '#F0FDFA',
  },
  {
    key: 'email_notify_admins',
    title: 'Admin & Room Handler Emails',
    description:
      'Send new booking request alerts and cancellation notices to Admins, Portal Admins, and Room Handlers.',
    icon: AdminIcon,
    color: '#0284C7',
    bg: '#F0F9FF',
  },
];

export default function AdminEmailSettings() {
  const { user, isSuperAdmin, hasPermission } = useAuth();
  const canEdit = isSuperAdmin || hasPermission('Settings:Edit');

  const [settings, setSettings] = useState({
    email_notifications_enabled: true,
    email_notify_organizer: true,
    email_notify_manager: true,
    email_notify_admins: true,
  });
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const [fromEmail, setFromEmail] = useState('Meetspace@nirmaan.org');
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [testEmail, setTestEmail] = useState(user?.email || '');
  const [sendingTest, setSendingTest] = useState(false);

  useEffect(() => {
    if (user?.email && !testEmail) {
      setTestEmail(user.email);
    }
  }, [user?.email]);

  useEffect(() => {
    let active = true;
    const fetchSettings = async () => {
      try {
        setLoading(true);
        const res = await api.get('/settings');
        if (!active) return;
        const data = res.data || {};
        setSettings({
          email_notifications_enabled: data.email_notifications_enabled !== false,
          email_notify_organizer: data.email_notify_organizer !== false,
          email_notify_manager: data.email_notify_manager !== false,
          email_notify_admins: data.email_notify_admins !== false,
        });
        if (data.email_from) setFromEmail(data.email_from);
        setSmtpConfigured(!!data.smtp_configured);
      } catch (err) {
        if (active) {
          setFeedback({
            type: 'error',
            text: err.response?.data?.error || 'Failed to load email settings',
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchSettings();
    return () => {
      active = false;
    };
  }, []);

  const handleToggle = async (key) => {
    if (!canEdit || savingKey) return;
    const nextValue = !settings[key];
    setSettings((prev) => ({ ...prev, [key]: nextValue }));
    setSavingKey(key);
    setFeedback(null);

    try {
      const res = await api.put('/settings', { [key]: nextValue });
      const data = res.data || {};
      setSettings((prev) => ({
        ...prev,
        [key]: data[key] !== undefined ? !!data[key] : nextValue,
      }));
      setFeedback({
        type: 'success',
        text: 'Email notification preference saved.',
      });
    } catch (err) {
      setSettings((prev) => ({ ...prev, [key]: !nextValue }));
      setFeedback({
        type: 'error',
        text: err.response?.data?.error || 'Failed to update email setting',
      });
    } finally {
      setSavingKey(null);
    }
  };

  const handleSendTestEmail = async (e) => {
    e.preventDefault();
    if (!testEmail.trim()) {
      setFeedback({ type: 'error', text: 'Please enter a recipient email address.' });
      return;
    }

    setSendingTest(true);
    setFeedback(null);
    try {
      const res = await api.post('/booking/notifications/send-test-email', {
        email: testEmail.trim(),
        from: fromEmail.trim() || undefined,
      });
      setFeedback({
        type: 'success',
        text: res.data?.message || `Test email sent to ${testEmail.trim()}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.error || 'Failed to send test email.',
      });
    } finally {
      setSendingTest(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
        <CircularProgress size={32} sx={{ color: '#4F46E5' }} />
      </Box>
    );
  }

  const masterEnabled = settings.email_notifications_enabled;

  return (
    <Box>
      {feedback && (
        <Alert
          severity={feedback.type}
          onClose={() => setFeedback(null)}
          sx={{ mb: 2, borderRadius: 2 }}
        >
          {feedback.text}
        </Alert>
      )}

      {/* Master Control Card */}
      <Card
        variant="outlined"
        sx={{
          mb: 2.5,
          borderRadius: 2.5,
          borderColor: masterEnabled ? '#C7D2FE' : '#FECACA',
          bgcolor: masterEnabled ? '#FAFBFF' : '#FEF2F2',
        }}
      >
        <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            alignItems={{ xs: 'flex-start', sm: 'center' }}
            justifyContent="space-between"
            spacing={2}
          >
            <Stack direction="row" spacing={1.75} alignItems="center">
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  bgcolor: masterEnabled ? '#4F46E5' : '#DC2626',
                  color: '#FFFFFF',
                  flexShrink: 0,
                }}
              >
                <MasterEmailIcon />
              </Box>
              <Box>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#0F172A' }}>
                    Automated Email Notifications
                  </Typography>
                  <Chip
                    size="small"
                    label={masterEnabled ? 'Active' : 'Paused'}
                    sx={{
                      fontWeight: 700,
                      fontSize: '0.72rem',
                      bgcolor: masterEnabled ? '#DCFCE7' : '#FEE2E2',
                      color: masterEnabled ? '#15803D' : '#B91C1C',
                    }}
                  />
                </Stack>
                <Typography variant="body2" sx={{ color: '#475569', mt: 0.25 }}>
                  Master switch for all automated booking, approval, rejection, and cancellation emails.
                  Turn off to pause all outgoing emails across the portal.
                </Typography>
              </Box>
            </Stack>

            <Switch
              checked={masterEnabled}
              onChange={() => handleToggle('email_notifications_enabled')}
              disabled={!canEdit || savingKey === 'email_notifications_enabled'}
              color="primary"
              inputProps={{ 'aria-label': 'Toggle all automated email notifications' }}
            />
          </Stack>
        </CardContent>
      </Card>

      {/* Recipient Group Controls */}
      <Card variant="outlined" sx={{ mb: 2.5, borderRadius: 2.5, borderColor: '#E2E8F0' }}>
        <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#0F172A', mb: 0.5 }}>
            Recipient Group Controls
          </Typography>
          <Typography variant="body2" sx={{ color: '#64748B', mb: 2 }}>
            Choose exactly who receives automated emails when bookings are created, approved, rejected, or cancelled.
          </Typography>

          <Stack divider={<Divider flexItem />} spacing={1.5}>
            {EMAIL_TOGGLES.map((item) => {
              const IconComp = item.icon;
              const checked = !!settings[item.key];
              const disabled = !canEdit || !masterEnabled || savingKey === item.key;

              return (
                <Stack
                  key={item.key}
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  spacing={2}
                  sx={{
                    py: 0.75,
                    opacity: masterEnabled ? 1 : 0.55,
                  }}
                >
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Box
                      sx={{
                        width: 38,
                        height: 38,
                        borderRadius: 1.75,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        bgcolor: item.bg,
                        color: item.color,
                        flexShrink: 0,
                      }}
                    >
                      <IconComp fontSize="small" />
                    </Box>
                    <Box>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Typography variant="body1" sx={{ fontWeight: 600, color: '#0F172A' }}>
                          {item.title}
                        </Typography>
                        <Chip
                          size="small"
                          label={checked && masterEnabled ? 'Sending' : 'Off'}
                          sx={{
                            height: 20,
                            fontSize: '0.7rem',
                            fontWeight: 600,
                            bgcolor: checked && masterEnabled ? '#EFF6FF' : '#F1F5F9',
                            color: checked && masterEnabled ? '#1D4ED8' : '#64748B',
                          }}
                        />
                      </Stack>
                      <Typography variant="caption" sx={{ color: '#64748B', display: 'block', mt: 0.25 }}>
                        {item.description}
                      </Typography>
                    </Box>
                  </Stack>

                  <Switch
                    checked={checked}
                    onChange={() => handleToggle(item.key)}
                    disabled={disabled}
                    color="primary"
                    inputProps={{ 'aria-label': item.title }}
                  />
                </Stack>
              );
            })}
          </Stack>
        </CardContent>
      </Card>

      {/* Send Test Email */}
      <Card variant="outlined" sx={{ borderRadius: 2.5, borderColor: '#E2E8F0' }}>
        <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
          <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between" flexWrap="wrap" sx={{ mb: 0.5 }}>
            <Stack direction="row" spacing={1} alignItems="center">
              <EmailIcon sx={{ fontSize: 20, color: '#0284C7' }} />
              <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#0F172A' }}>
                Verify SMTP Delivery (Test Email)
              </Typography>
            </Stack>
            <Chip
              size="small"
              label={smtpConfigured ? 'SMTP Configured' : 'Dev Console Mode'}
              sx={{
                fontSize: '0.7rem',
                fontWeight: 600,
                bgcolor: smtpConfigured ? '#DCFCE7' : '#EFF6FF',
                color: smtpConfigured ? '#15803D' : '#1D4ED8',
              }}
            />
          </Stack>
          <Typography variant="body2" sx={{ color: '#64748B', mb: 2 }}>
            Send a test email directly to verify SMTP delivery, even when automated booking notifications are paused.
          </Typography>

          <Box component="form" onSubmit={handleSendTestEmail}>
            <Grid container spacing={1.5} alignItems="center">
              <Grid item xs={12} sm={4} md={4}>
                <TextField
                  fullWidth
                  size="small"
                  type="email"
                  label="Mail Send From"
                  value={fromEmail}
                  onChange={(e) => setFromEmail(e.target.value)}
                  placeholder="Meetspace@nirmaan.org"
                />
              </Grid>
              <Grid item xs={12} sm={4} md={5}>
                <TextField
                  fullWidth
                  size="small"
                  type="email"
                  label="Mail Received To"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="name@nirmaan.org"
                />
              </Grid>
              <Grid item xs={12} sm={4} md={3}>
                <Button
                  type="submit"
                  variant="contained"
                  fullWidth
                  disabled={sendingTest}
                  startIcon={sendingTest ? <CircularProgress size={16} color="inherit" /> : <SendIcon />}
                  sx={{
                    bgcolor: '#4F46E5',
                    '&:hover': { bgcolor: '#4338CA' },
                    textTransform: 'none',
                    fontWeight: 600,
                    py: 1,
                  }}
                >
                  {sendingTest ? 'Sending...' : 'Send Test Email'}
                </Button>
              </Grid>
            </Grid>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}

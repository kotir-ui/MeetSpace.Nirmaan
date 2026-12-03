import React, { useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  Typography,
  Tabs,
  Tab,
  Checkbox,
  FormControlLabel,
  Button,
  Chip,
  Grid,
  Paper,
  Alert,
  CircularProgress,
  Stack,
  Divider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  ToggleButton,
  ToggleButtonGroup,
  TextField,
  InputAdornment,
} from '@mui/material';
import {
  Security as SecurityIcon,
  Lock as LockIcon,
  Save as SaveIcon,
  Person as PersonIcon,
  Search as SearchIcon,
} from '@mui/icons-material';
import api from '../../../../api/client.js';
import { useAuth } from '../../../../context/AuthContext.jsx';

export default function AdminRolesPermissions() {
  const { isSuperAdmin } = useAuth();
  const [roles, setRoles] = useState([]);
  const [activeTab, setActiveTab] = useState(null); // roleId or 'user-access'
  const [roleData, setRoleData] = useState(null);
  const [grantedIds, setGrantedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // User-Based Access state
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [userSearch, setUserSearch] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [userPerms, setUserPerms] = useState([]);
  const [userLoading, setUserLoading] = useState(false);

  useEffect(() => {
    if (!isSuperAdmin) return;
    Promise.all([api.get('/users/roles'), api.get('/users'), api.get('/departments')])
      .then(([rolesRes, usersRes, deptsRes]) => {
        const ROLE_ORDER = ['Super Admin', 'Admin', 'Portal Admin', 'Manager', 'Employee'];
        const rawRoles = rolesRes.data?.data || rolesRes.data || [];
        const roleList = [...rawRoles].sort((a, b) => {
          const ia = ROLE_ORDER.indexOf(a.name);
          const ib = ROLE_ORDER.indexOf(b.name);
          return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
        });
        setRoles(roleList);
        const adminRole = roleList.find((r) => r.name === 'Admin') || roleList[0];
        if (adminRole) setActiveTab(adminRole.id);

        const userList = usersRes.data?.data || usersRes.data || [];
        setUsers(userList);
        const firstNonSuper = userList.find((u) => u.role?.name !== 'Super Admin') || userList[0];
        if (firstNonSuper) setSelectedUserId(firstNonSuper.id);

        setDepartments(deptsRes.data?.data || deptsRes.data || []);
      })
      .catch((err) => {
        setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to load RBAC data' });
      })
      .finally(() => setLoading(false));
  }, [isSuperAdmin]);

  useEffect(() => {
    if (!activeTab || activeTab === 'user-access' || !isSuperAdmin) return;
    setLoading(true);
    setFeedback({ type: '', message: '' });
    api
      .get(`/users/roles/${activeTab}/permissions`)
      .then((res) => {
        const data = res.data?.data;
        setRoleData(data);
        const ids = new Set((data?.permissions || []).filter((p) => p.granted).map((p) => p.id));
        setGrantedIds(ids);
      })
      .catch((err) => {
        setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to load role permissions' });
      })
      .finally(() => setLoading(false));
  }, [activeTab, isSuperAdmin]);

  useEffect(() => {
    if (activeTab !== 'user-access' || !selectedUserId || !isSuperAdmin) return;
    setUserLoading(true);
    setFeedback({ type: '', message: '' });
    api
      .get(`/users/${selectedUserId}/access-preview`)
      .then((res) => {
        setUserPerms(res.data?.data?.detailedPermissions || []);
      })
      .catch((err) => {
        setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to load user permissions' });
      })
      .finally(() => setUserLoading(false));
  }, [activeTab, selectedUserId, isSuperAdmin]);

  if (!isSuperAdmin) {
    return (
      <Alert severity="error">
        Access Denied: Only Super Admin can manage roles and permissions.
      </Alert>
    );
  }

  const isUserTab = activeTab === 'user-access';
  const selectedUserObj = users.find((u) => u.id === selectedUserId);
  const isUserLocked = selectedUserObj?.role?.name === 'Super Admin';
  const isRoleLocked = roleData?.role?.locked || roleData?.role?.name === 'Super Admin';

  const handleTogglePermission = (permId) => {
    if (isRoleLocked) return;
    setGrantedIds((prev) => {
      const next = new Set(prev);
      if (next.has(permId)) next.delete(permId);
      else next.add(permId);
      return next;
    });
  };

  const handleToggleModule = (perms, grantAll) => {
    if (isRoleLocked) return;
    setGrantedIds((prev) => {
      const next = new Set(prev);
      perms.forEach((p) => {
        if (grantAll) next.add(p.id);
        else next.delete(p.id);
      });
      return next;
    });
  };

  const handleUserOverrideChange = (permId, nextStatus) => {
    if (!nextStatus || isUserLocked) return;
    setUserPerms((prev) =>
      prev.map((p) => (p.id === permId ? { ...p, overrideStatus: nextStatus === 'inherit' ? null : nextStatus } : p))
    );
  };

  const handleSave = async () => {
    if (isUserTab) {
      if (isUserLocked || !selectedUserId) return;
      try {
        setSaving(true);
        setFeedback({ type: '', message: '' });
        const overrides = userPerms.map((p) => ({
          permissionId: p.id,
          status: p.overrideStatus || 'inherit',
        }));
        const res = await api.put(`/users/${selectedUserId}/permissions`, { overrides });
        setFeedback({
          type: 'success',
          message: res.data?.message || 'User-based access updated successfully',
        });
      } catch (err) {
        setFeedback({
          type: 'error',
          message: err.response?.data?.message || 'Failed to save user permissions',
        });
      } finally {
        setSaving(false);
      }
      return;
    }

    if (isRoleLocked || !activeTab) return;
    try {
      setSaving(true);
      setFeedback({ type: '', message: '' });
      const res = await api.put(`/users/roles/${activeTab}/permissions`, {
        permissionIds: Array.from(grantedIds),
      });
      setFeedback({
        type: 'success',
        message: res.data?.message || 'Role permissions updated successfully',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to save role permissions',
      });
    } finally {
      setSaving(false);
    }
  };

  const grouped = roleData?.grouped || {};
  const userGrouped = userPerms.reduce((acc, p) => {
    if (!acc[p.module]) acc[p.module] = [];
    acc[p.module].push(p);
    return acc;
  }, {});

  const showSaveButton = isUserTab ? !isUserLocked : !isRoleLocked;

  return (
    <Card elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
      <CardHeader
        title={
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <SecurityIcon color="primary" sx={{ fontSize: 18 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: { xs: '0.82rem', sm: '0.875rem' } }}>
              Super Admin RBAC Control Center
            </Typography>
          </Box>
        }
        subheader="Manage permissions by Role or per individual User (User-Based Access). Super Admin permissions are locked (57/57)."
        subheaderTypographyProps={{ sx: { fontSize: '0.78rem' } }}
        action={
          showSaveButton && (
            <Button
              variant="contained"
              size="small"
              startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}
              onClick={handleSave}
              disabled={saving || loading || userLoading}
              sx={{ textTransform: 'none', fontWeight: 600 }}
            >
              {saving ? 'Saving...' : isUserTab ? 'Save User Access' : `Save (${grantedIds.size} Granted)`}
            </Button>
          )
        }
      />
      <Divider />
      <CardContent>
        <Tabs
          value={activeTab || false}
          onChange={(e, val) => setActiveTab(val)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}
        >
          {roles.map((r) => (
            <Tab
              key={r.id}
              value={r.id}
              label={
                <Stack direction="row" spacing={0.75} alignItems="center">
                  <span>{r.name}</span>
                  {r.name === 'Super Admin' && <LockIcon sx={{ fontSize: 14, color: '#DC2626' }} />}
                </Stack>
              }
              sx={{ textTransform: 'none', fontWeight: 600 }}
            />
          ))}
          <Tab
            value="user-access"
            label={
              <Stack direction="row" spacing={0.75} alignItems="center">
                <PersonIcon sx={{ fontSize: 16, color: '#0284C7' }} />
                <span>User-Based Access</span>
              </Stack>
            }
            sx={{ textTransform: 'none', fontWeight: 700, color: 'primary.main' }}
          />
        </Tabs>

        {feedback.message && (
          <Alert severity={feedback.type || 'info'} sx={{ mb: 2 }}>
            {feedback.message}
          </Alert>
        )}

        {isUserTab ? (() => {
          const q = userSearch.trim().toLowerCase();
          const filteredUsers = users.filter((u) => {
            const uDeptId = u.department_id || u.departmentGroup?.id;
            const matchesDept = deptFilter === 'ALL' || String(uDeptId) === String(deptFilter);
            const matchesSearch =
              !q ||
              (u.name || '').toLowerCase().includes(q) ||
              (u.email || '').toLowerCase().includes(q) ||
              (u.employee_id || '').toLowerCase().includes(q);
            return matchesDept && matchesSearch;
          });
          const effectiveSelectedUserId = filteredUsers.some((u) => u.id === selectedUserId)
            ? selectedUserId
            : (filteredUsers[0]?.id || '');

          return (
          <Box>
            <Grid container spacing={1.5} alignItems="center" sx={{ mb: 2 }}>
              <Grid item xs={12} sm={4} md={3}>
                <FormControl size="small" fullWidth>
                  <InputLabel>Filter Department</InputLabel>
                  <Select
                    value={deptFilter}
                    onChange={(e) => {
                      const nextDept = e.target.value;
                      setDeptFilter(nextDept);
                      const nextMatch = users.find((u) =>
                        nextDept === 'ALL' || String(u.department_id || u.departmentGroup?.id) === String(nextDept)
                      );
                      if (nextMatch) setSelectedUserId(nextMatch.id);
                    }}
                    label="Filter Department"
                  >
                    <MenuItem value="ALL">All Departments</MenuItem>
                    {departments.map((d) => (
                      <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={4} md={4}>
                <TextField
                  size="small"
                  fullWidth
                  placeholder="Search user by name, email, ID..."
                  value={userSearch}
                  onChange={(e) => {
                    const nextQ = e.target.value;
                    setUserSearch(nextQ);
                    const nq = nextQ.trim().toLowerCase();
                    const nextMatch = users.find((u) => {
                      const uDeptId = u.department_id || u.departmentGroup?.id;
                      const mDept = deptFilter === 'ALL' || String(uDeptId) === String(deptFilter);
                      const mSearch = !nq || (u.name || '').toLowerCase().includes(nq) || (u.email || '').toLowerCase().includes(nq);
                      return mDept && mSearch;
                    });
                    if (nextMatch) setSelectedUserId(nextMatch.id);
                  }}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={4} md={5}>
                <FormControl size="small" fullWidth>
                  <InputLabel>Select User ({filteredUsers.length})</InputLabel>
                  <Select
                    value={effectiveSelectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                    label={`Select User (${filteredUsers.length})`}
                  >
                    {filteredUsers.length === 0 ? (
                      <MenuItem disabled value="">No users match filter</MenuItem>
                    ) : (
                      filteredUsers.map((u) => (
                        <MenuItem key={u.id} value={u.id}>
                          {u.name} ({u.email}) — {u.role?.name || 'Employee'}
                        </MenuItem>
                      ))
                    )}
                  </Select>
                </FormControl>
              </Grid>
            </Grid>

            {isUserLocked && (
              <Alert severity="info" icon={<LockIcon />} sx={{ mb: 2 }}>
                <strong>Super Admin</strong> users hold all 57/57 permissions permanently and cannot be restricted.
              </Alert>
            )}

            {userLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
                <CircularProgress />
              </Box>
            ) : (
              <Grid container spacing={2}>
                {Object.entries(userGrouped).map(([moduleName, perms]) => (
                  <Grid item xs={12} md={6} key={moduleName}>
                    <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2, height: '100%' }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                        {moduleName}
                      </Typography>
                      <Divider sx={{ mb: 1 }} />
                      <Stack spacing={1}>
                        {perms.map((p) => (
                          <Box
                            key={p.id}
                            sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}
                          >
                            <Box>
                              <Typography variant="body2" sx={{ fontSize: '0.82rem', fontWeight: 600 }}>
                                {p.action}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {p.overrideStatus ? `Override: ${p.overrideStatus}` : p.granted ? 'Role: granted' : 'Role: denied'}
                              </Typography>
                            </Box>
                            {isUserLocked || p.source === 'locked' ? (
                              <Chip icon={<LockIcon />} label="Locked" size="small" />
                            ) : (
                              <ToggleButtonGroup
                                size="small"
                                exclusive
                                value={p.overrideStatus || 'inherit'}
                                onChange={(e, val) => handleUserOverrideChange(p.id, val)}
                              >
                                <ToggleButton value="inherit" sx={{ textTransform: 'none', px: 1, py: 0.25, fontSize: '0.72rem' }}>
                                  Role
                                </ToggleButton>
                                <ToggleButton value="granted" color="success" sx={{ textTransform: 'none', px: 1, py: 0.25, fontSize: '0.72rem' }}>
                                  Grant
                                </ToggleButton>
                                <ToggleButton value="denied" color="error" sx={{ textTransform: 'none', px: 1, py: 0.25, fontSize: '0.72rem' }}>
                                  Revoke
                                </ToggleButton>
                              </ToggleButtonGroup>
                            )}
                          </Box>
                        ))}
                      </Stack>
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            )}
          </Box>
          );
        })() : (
          <>
            {isRoleLocked && (
              <Alert severity="info" icon={<LockIcon />} sx={{ mb: 2 }}>
                <strong>Super Admin</strong> holds all 57/57 permissions permanently and cannot be restricted or downgraded.
              </Alert>
            )}

            {loading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
                <CircularProgress />
              </Box>
            ) : (
              <Grid container spacing={2}>
                {Object.entries(grouped).map(([moduleName, perms]) => {
                  const allGranted = perms.every((p) => grantedIds.has(p.id));
                  return (
                    <Grid item xs={12} md={6} lg={4} key={moduleName}>
                      <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2, height: '100%' }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                            {moduleName}
                          </Typography>
                          <Chip
                            size="small"
                            label={allGranted ? 'All ON' : 'Toggle All'}
                            color={allGranted ? 'primary' : 'default'}
                            variant={allGranted ? 'filled' : 'outlined'}
                            onClick={isRoleLocked ? undefined : () => handleToggleModule(perms, !allGranted)}
                            sx={{ fontSize: '0.7rem', height: 22, cursor: isRoleLocked ? 'default' : 'pointer' }}
                          />
                        </Box>
                        <Divider sx={{ mb: 1 }} />
                        <Stack spacing={0.25}>
                          {perms.map((p) => (
                            <FormControlLabel
                              key={p.id}
                              control={
                                <Checkbox
                                  size="small"
                                  checked={isRoleLocked || grantedIds.has(p.id)}
                                  onChange={() => handleTogglePermission(p.id)}
                                  disabled={isRoleLocked}
                                  sx={{ py: 0.35 }}
                                />
                              }
                              label={
                                <Typography variant="body2" sx={{ fontSize: '0.82rem' }}>
                                  {p.action}
                                </Typography>
                              }
                            />
                          ))}
                        </Stack>
                      </Paper>
                    </Grid>
                  );
                })}
              </Grid>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

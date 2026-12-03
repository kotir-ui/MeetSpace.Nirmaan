import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Alert,
  Snackbar,
  CircularProgress,
  IconButton,
  Tooltip,
  Chip,
  Avatar,
  Stack,
  Typography,
  InputAdornment,
  Drawer,
  Divider,
  ToggleButton,
  ToggleButtonGroup,
} from '@mui/material';
import {
  PersonAdd as PersonAddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  AdminPanelSettings as RoleIcon,
  Search as SearchIcon,
  Clear as ClearIcon,
  FilterList as FilterListIcon,
  Security as SecurityIcon,
  Lock as LockIcon,
} from '@mui/icons-material';
import api from '../../../../api/client.js';
import { useAuth } from '../../../../context/AuthContext.jsx';

const DEFAULT_ROLES = [
  { id: 1, name: 'Super Admin', description: 'Full system control and configuration access' },
  { id: 2, name: 'Admin', description: 'Administrative and room management control' },
  { id: 3, name: 'Manager', description: 'Department manager and booking approver' },
  { id: 4, name: 'Employee', description: 'Standard employee and room booking user' },
  { id: 5, name: 'Viewer', description: 'Read-only viewer account' },
];

const DEFAULT_USERS = [
  {
    id: 1,
    employee_id: 'EMP0001',
    name: 'Super Admin',
    email: 'superadmin@nirmaan.org',
    designation: 'System Administrator',
    role: { id: 1, name: 'Super Admin' },
    departmentGroup: { id: 1, name: 'Engineering' },
    status: 'active',
  },
  {
    id: 2,
    employee_id: 'EMP0002',
    name: 'Admin',
    email: 'admin@nirmaan.org',
    designation: 'Administrator',
    role: { id: 2, name: 'Admin' },
    departmentGroup: { id: 1, name: 'Engineering' },
    status: 'active',
  },
  {
    id: 3,
    employee_id: 'EMP0003',
    name: 'Manager',
    email: 'manager@nirmaan.org',
    designation: 'Department Head',
    role: { id: 3, name: 'Manager' },
    departmentGroup: { id: 2, name: 'Human Resources' },
    status: 'active',
  },
  {
    id: 4,
    employee_id: 'EMP0004',
    name: 'Employee User',
    email: 'emp1@nirmaan.org',
    designation: 'Software Developer',
    role: { id: 4, name: 'Employee' },
    departmentGroup: { id: 1, name: 'Engineering' },
    status: 'active',
  },
  {
    id: 5,
    employee_id: 'EMP0009',
    name: 'Viewer',
    email: 'viewer@nirmaan.org',
    designation: 'Guest User',
    role: { id: 5, name: 'Viewer' },
    departmentGroup: { id: 3, name: 'Marketing' },
    status: 'active',
  },
];

const SIDEBAR_TAB_CONTROLS = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    section: 'Workspace',
    permissionKeys: ['Dashboard:View'],
  },
  {
    key: 'book-room',
    label: 'Book Room',
    section: 'Workspace',
    permissionKeys: ['Bookings:Create', 'Calendar:View'],
  },
  {
    key: 'my-bookings',
    label: 'My Bookings',
    section: 'Workspace',
    permissionKeys: ['MyBookings:View', 'Bookings:View'],
  },
  {
    key: 'room-operations',
    label: 'Room Operations',
    section: 'Administration',
    permissionKeys: ['Approvals:View', 'MeetingRooms:Create', 'MeetingRooms:Edit', 'MeetingRooms:Maintenance'],
  },
  {
    key: 'admin-control',
    label: 'Admin Control',
    section: 'Administration',
    permissionKeys: ['Users:View', 'Departments:View', 'RolesPermissions:View'],
  },
  {
    key: 'reports',
    label: 'Reports',
    section: 'Administration',
    permissionKeys: ['Reports:View'],
  },
];

export default function AdminUsersManagement() {
  const { isSuperAdmin } = useAuth();
  const [users, setUsers] = useState(DEFAULT_USERS);
  const [permDrawerOpen, setPermDrawerOpen] = useState(false);
  const [permUser, setPermUser] = useState(null);
  const [userDetailedPerms, setUserDetailedPerms] = useState([]);
  const [permLoading, setPermLoading] = useState(false);
  const [permSaving, setPermSaving] = useState(false);
  const [departments, setDepartments] = useState([]);
  const [roles, setRoles] = useState(DEFAULT_ROLES);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [baseRoleId, setBaseRoleId] = useState('');
  const [dialogUserPerms, setDialogUserPerms] = useState([]);
  const [dialogPermsLoading, setDialogPermsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [form, setForm] = useState({
    employee_id: '',
    email: '',
    first_name: '',
    last_name: '',
    password: '',
    role_id: '',
    department_id: '',
    designation: '',
  });

  useEffect(() => {
    fetchUsers();
    fetchDepartments();
    fetchRoles();
  }, []);

  useEffect(() => {
    if (!open || form.role_id !== '__USER_BASED__' || !isSuperAdmin) return;
    let active = true;
    const loadDialogPerms = async () => {
      try {
        setDialogPermsLoading(true);
        if (editingId) {
          const res = await api.get(`/users/${editingId}/access-preview`);
          if (active) setDialogUserPerms(res.data?.data?.detailedPermissions || []);
        } else if (baseRoleId) {
          const res = await api.get(`/users/roles/${baseRoleId}/permissions`);
          if (active) {
            const perms = (res.data?.data?.permissions || []).map((p) => ({
              id: p.id,
              module: p.module,
              action: p.action,
              roleStatus: p.granted ? 'granted' : 'denied',
              overrideStatus: null,
            }));
            setDialogUserPerms(perms);
          }
        }
      } catch (err) {
        console.error('Failed to load user-based permissions for dialog:', err);
      } finally {
        if (active) setDialogPermsLoading(false);
      }
    };
    loadDialogPerms();
    return () => {
      active = false;
    };
  }, [open, form.role_id, editingId, baseRoleId, isSuperAdmin]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await api.get('/users');
      const data = response.data?.data || (Array.isArray(response.data) ? response.data : []);
      if (data && data.length > 0) {
        setUsers(data);
      } else {
        setUsers(DEFAULT_USERS);
      }
    } catch (err) {
      console.error('Failed to fetch users:', err);
      setUsers(DEFAULT_USERS);
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartments = async () => {
    try {
      const response = await api.get('/departments');
      const data = response.data?.data || (Array.isArray(response.data) ? response.data : []);
      setDepartments(data);
    } catch (err) {
      console.error('Failed to fetch departments', err);
      setDepartments([]);
    }
  };

  const fetchRoles = async () => {
    try {
      const response = await api.get('/users/roles');
      const data = response.data?.data || (Array.isArray(response.data) ? response.data : []);
      if (data && data.length > 0) {
        setRoles(data);
      } else {
        setRoles(DEFAULT_ROLES);
      }
    } catch (err) {
      console.error('Failed to fetch roles:', err);
      setRoles(DEFAULT_ROLES);
    }
  };

  const openPermissionsDrawer = async (targetUser) => {
    setPermUser(targetUser);
    setPermDrawerOpen(true);
    setPermLoading(true);
    try {
      const res = await api.get(`/users/${targetUser.id}/access-preview`);
      setUserDetailedPerms(res.data?.data?.detailedPermissions || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load user permissions');
    } finally {
      setPermLoading(false);
    }
  };

  const handleSidebarTabOverrideChange = (permissionKeys, nextStatus) => {
    if (!nextStatus) return;
    setUserDetailedPerms((prev) =>
      prev.map((p) => {
        const key = `${p.module}:${p.action}`;
        if (!permissionKeys.includes(key)) return p;
        return { ...p, overrideStatus: nextStatus === 'inherit' ? null : nextStatus };
      })
    );
  };

  const handleSaveUserOverrides = async () => {
    if (!permUser) return;
    try {
      setPermSaving(true);
      const overrides = userDetailedPerms.map((p) => ({
        permissionId: p.id,
        status: p.overrideStatus || 'inherit',
      }));
      const res = await api.put(`/users/${permUser.id}/permissions`, { overrides });
      setSuccess(res.data?.message || 'User permission overrides saved');
      setPermDrawerOpen(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save user permission overrides');
    } finally {
      setPermSaving(false);
    }
  };

  const handleOpen = (user = null) => {
    if (user) {
      setEditingId(user.id);
      const fullName = user.name || '';
      const nameParts = fullName.split(' ');
      const userRoleId = user.role_id || user.role?.id || '';
      setBaseRoleId(userRoleId);
      setDialogUserPerms([]);
      setForm({
        employee_id: user.employee_id || '',
        email: user.email || '',
        first_name: user.first_name || nameParts[0] || '',
        last_name: user.last_name || nameParts.slice(1).join(' ') || '',
        designation: user.designation || '',
        role_id: userRoleId,
        department_id: user.department_id || user.departmentGroup?.id || '',
        password: '',
      });
    } else {
      setEditingId(null);
      const autoEmpId = `EMP${Math.floor(1000 + Math.random() * 9000)}`;
      const defaultEmpRole = roles.find((r) => r.name === 'Employee')?.id || (roles.length > 0 ? roles[roles.length - 1].id : '');
      setBaseRoleId(defaultEmpRole);
      setDialogUserPerms([]);
      setForm({
        employee_id: autoEmpId,
        email: '',
        first_name: '',
        last_name: '',
        designation: '',
        password: '',
        role_id: defaultEmpRole,
        department_id: '',
      });
    }
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setError('');
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      setError('');

      // Validation
      const trimmedEmail = (form.email || '').trim();
      const trimmedFirstName = (form.first_name || '').trim();

      const isUserBased = form.role_id === '__USER_BASED__';
      const resolvedRoleId = isUserBased ? baseRoleId : form.role_id;

      if (!trimmedEmail || !trimmedFirstName || !resolvedRoleId) {
        setError('Please fill in required fields: Email Address, First Name, and Role');
        setLoading(false);
        return;
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedEmail)) {
        setError('Please enter a valid email address (e.g. name@nirmaan.org)');
        setLoading(false);
        return;
      }

      if (!editingId && (!form.password || form.password.length < 6)) {
        setError('Password is required for new users (min 6 characters)');
        setLoading(false);
        return;
      }

      const fullName = `${trimmedFirstName} ${(form.last_name || '').trim()}`.trim();
      const payload = {
        employee_id: form.employee_id || `EMP${Math.floor(1000 + Math.random() * 9000)}`,
        name: fullName,
        email: trimmedEmail,
        first_name: trimmedFirstName,
        last_name: (form.last_name || '').trim(),
        designation: form.designation || null,
        role_id: parseInt(resolvedRoleId, 10),
        department_id: form.department_id ? parseInt(form.department_id, 10) : null,
      };

      if (form.password) {
        payload.password = form.password;
      }

      let savedUserId = editingId;
      if (editingId) {
        await api.put(`/users/${editingId}`, payload);
      } else {
        const saveRes = await api.post('/users', payload);
        savedUserId = saveRes.data?.data?.id;
      }

      if (isUserBased && isSuperAdmin && savedUserId && dialogUserPerms.length > 0) {
        const overrides = dialogUserPerms.map((p) => ({
          permissionId: p.id,
          status: p.overrideStatus || 'inherit',
        }));
        await api.put(`/users/${savedUserId}/permissions`, { overrides });
      }

      setSuccess(
        isUserBased
          ? 'User and User-Based Access permissions saved successfully'
          : editingId
            ? 'User and role updated successfully'
            : 'User created successfully'
      );

      handleClose();
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save user');
    } finally {
      setLoading(false);
    }
  };

  // Filtered users calculation
  const filteredUsers = users.filter((u) => {
    const displayName = u.name || `${u.first_name || ''} ${u.last_name || ''}`.trim() || '';
    const email = u.email || '';
    const empId = u.employee_id || '';
    const searchLower = searchTerm.toLowerCase().trim();

    const matchesSearch =
      !searchLower ||
      displayName.toLowerCase().includes(searchLower) ||
      email.toLowerCase().includes(searchLower) ||
      empId.toLowerCase().includes(searchLower);

    if (!matchesSearch) return false;

    if (roleFilter !== 'ALL') {
      const userRoleId = u.role_id || u.role?.id;
      const userRoleName = roles.find((r) => r.id === u.role_id)?.name || u.role?.name || (typeof u.role === 'string' ? u.role : '');
      const matchesRole =
        String(userRoleId) === String(roleFilter) ||
        userRoleName?.toLowerCase() === String(roleFilter).toLowerCase();
      if (!matchesRole) return false;
    }

    if (departmentFilter !== 'ALL') {
      const userDeptId = u.department_id || u.departmentGroup?.id || u.department?.id;
      const userDeptName = departments.find((d) => d.id === u.department_id)?.name || u.departmentGroup?.name || u.department?.name || (typeof u.department === 'string' ? u.department : '');
      const matchesDept =
        String(userDeptId) === String(departmentFilter) ||
        userDeptName?.toLowerCase() === String(departmentFilter).toLowerCase();
      if (!matchesDept) return false;
    }

    return true;
  });

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;

    try {
      setLoading(true);
      await api.delete(`/users/${id}`);
      setSuccess('User deleted successfully');
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete user');
    } finally {
      setLoading(false);
    }
  };

  const getRoleChipColor = (roleName) => {
    switch (roleName) {
      case 'Super Admin':
        return { color: 'error', variant: 'filled' };
      case 'Admin':
        return { color: 'primary', variant: 'filled' };
      case 'Department Manager':
      case 'Department Head':
        return { color: 'warning', variant: 'filled' };
      case 'Employee':
        return { color: 'success', variant: 'filled' };
      default:
        return { color: 'info', variant: 'filled' };
    }
  };

  return (
    <Box>
      <Card elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
        <CardHeader
          title={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <RoleIcon color="primary" sx={{ fontSize: 18 }} />
              <Typography variant="subtitle2" sx={{ fontWeight: 600, fontSize: { xs: '0.82rem', sm: '0.875rem' } }}>
                Users & Role Assignments
              </Typography>
            </Box>
          }
        />
        <CardContent sx={{ pt: 0 }}>
          {loading && <CircularProgress size={28} sx={{ my: 2, display: 'block', mx: 'auto' }} />}

          {/* Filter Bar */}
          <Box sx={{ mb: 2.5, p: 1.5, bgcolor: 'action.hover', borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
            <Box
              sx={{
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                flexWrap: 'wrap',
                gap: 1.5,
                alignItems: 'center',
              }}
            >
              <TextField
                placeholder="Search by name, email, or employee ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                size="small"
                sx={{
                  flex: { xs: '1 1 100%', sm: '1 1 220px' },
                  minWidth: { xs: '100%', sm: 180 },
                  bgcolor: 'background.paper',
                  borderRadius: 1,
                }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon fontSize="small" color="action" />
                    </InputAdornment>
                  ),
                  endAdornment: searchTerm ? (
                    <InputAdornment position="end">
                      <IconButton size="small" onClick={() => setSearchTerm('')} edge="end">
                        <ClearIcon fontSize="small" />
                      </IconButton>
                    </InputAdornment>
                  ) : null,
                }}
              />

              <FormControl
                size="small"
                sx={{
                  flex: { xs: '1 1 100%', sm: '0 0 auto' },
                  minWidth: { xs: '100%', sm: 140 },
                  bgcolor: 'background.paper',
                  borderRadius: 1,
                }}
              >
                <InputLabel>Role</InputLabel>
                <Select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  label="Role"
                >
                  <MenuItem value="ALL">All Roles</MenuItem>
                  {roles.map((r) => (
                    <MenuItem key={r.id} value={r.name}>
                      {r.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControl
                size="small"
                sx={{
                  flex: { xs: '1 1 100%', sm: '0 0 auto' },
                  minWidth: { xs: '100%', sm: 160 },
                  bgcolor: 'background.paper',
                  borderRadius: 1,
                }}
              >
                <InputLabel>Department</InputLabel>
                <Select
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  label="Department"
                >
                  <MenuItem value="ALL">All Departments</MenuItem>
                  {departments.map((d) => (
                    <MenuItem key={d.id} value={d.name}>
                      {d.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <Button
                variant="contained"
                size="small"
                startIcon={<PersonAddIcon />}
                onClick={() => handleOpen()}
                sx={{
                  textTransform: 'none',
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  height: 40,
                  px: 2,
                  width: { xs: '100%', sm: 'auto' },
                }}
              >
                Add New User
              </Button>

              {(searchTerm || roleFilter !== 'ALL' || departmentFilter !== 'ALL') && (
                <Button
                  size="small"
                  variant="outlined"
                  color="inherit"
                  startIcon={<ClearIcon fontSize="small" />}
                  onClick={() => {
                    setSearchTerm('');
                    setRoleFilter('ALL');
                    setDepartmentFilter('ALL');
                  }}
                  sx={{
                    textTransform: 'none',
                    whiteSpace: 'nowrap',
                    height: 40,
                    px: 1.5,
                    flexShrink: 0,
                    width: { xs: '100%', sm: 'auto' },
                  }}
                >
                  Clear Filters
                </Button>
              )}
            </Box>

            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1, px: 0.5 }}>
              <Typography variant="caption" color="text.secondary">
                Showing <strong>{filteredUsers.length}</strong> of {users.length} users
              </Typography>
              {(searchTerm || roleFilter !== 'ALL' || departmentFilter !== 'ALL') && (
                <Typography variant="caption" color="primary" sx={{ fontWeight: 500 }}>
                  Filters applied
                </Typography>
              )}
            </Box>
          </Box>

          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ bgcolor: 'action.hover' }}>
                  <TableCell sx={{ fontWeight: 600, width: 60 }} align="center">S.No</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>User</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Emp ID</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Role</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Department</TableCell>
                  <TableCell sx={{ fontWeight: 600 }} align="center">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredUsers.map((u, index) => {
                  const roleName = roles.find((r) => r.id === u.role_id)?.name || u.role?.name || (typeof u.role === 'string' ? u.role : 'Employee');
                  const deptName = departments.find((d) => d.id === u.department_id)?.name || u.departmentGroup?.name || u.department?.name || (typeof u.department === 'string' ? u.department : '-');
                  const chipProps = getRoleChipColor(roleName);
                  const displayName = u.name || `${u.first_name || ''} ${u.last_name || ''}`.trim() || u.email.split('@')[0];

                  return (
                    <TableRow key={u.id} hover>
                      <TableCell align="center" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                        {index + 1}
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={1.5} alignItems="center">
                          <Avatar sx={{ width: 34, height: 34, bgcolor: 'primary.main', fontSize: '0.875rem' }}>
                            {displayName.charAt(0).toUpperCase()}
                          </Avatar>
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              {displayName}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {u.email}
                            </Typography>
                          </Box>
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>
                          {u.employee_id || '-'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={roleName}
                          size="small"
                          color={chipProps.color}
                          variant={chipProps.variant}
                          sx={{ fontWeight: 600, fontSize: '0.75rem' }}
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {deptName}
                        </Typography>
                      </TableCell>
                      <TableCell align="center">
                        {isSuperAdmin && (
                          <Tooltip title={roleName === 'Super Admin' ? 'Super Admin (57/57 Locked)' : 'User Permission Overrides'}>
                            <span>
                              <IconButton
                                size="small"
                                onClick={() => openPermissionsDrawer(u)}
                                color="secondary"
                                disabled={roleName === 'Super Admin'}
                              >
                                <SecurityIcon fontSize="small" />
                              </IconButton>
                            </span>
                          </Tooltip>
                        )}
                        <Tooltip title="Edit Role & Details">
                          <IconButton
                            size="small"
                            onClick={() => handleOpen(u)}
                            color="primary"
                          >
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete User">
                          <IconButton
                            size="small"
                            onClick={() => handleDelete(u.id)}
                            color="error"
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>

          {users.length === 0 && !loading && (
            <Alert severity="info" sx={{ mt: 2 }}>No users found. Click "Add New User" to create one.</Alert>
          )}

          {users.length > 0 && filteredUsers.length === 0 && !loading && (
            <Alert
              severity="info"
              sx={{ mt: 2 }}
              action={
                <Button
                  color="inherit"
                  size="small"
                  onClick={() => {
                    setSearchTerm('');
                    setRoleFilter('ALL');
                    setDepartmentFilter('ALL');
                  }}
                >
                  Clear Filters
                </Button>
              }
            >
              No users match the selected filters.
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>
          {editingId ? 'Edit User & Assign Role' : 'Create New User'}
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Employee ID"
              name="employee_id"
              value={form.employee_id}
              onChange={handleChange}
              fullWidth
              size="small"
              helperText="Unique identifier for the user"
            />

            <Stack direction="row" spacing={2}>
              <TextField
                label="First Name"
                name="first_name"
                value={form.first_name}
                onChange={handleChange}
                fullWidth
                size="small"
                required
              />
              <TextField
                label="Last Name"
                name="last_name"
                value={form.last_name}
                onChange={handleChange}
                fullWidth
                size="small"
              />
            </Stack>

            <TextField
              label="Email Address *"
              name="email"
              value={form.email}
              onChange={handleChange}
              fullWidth
              size="small"
              type="email"
              required
              placeholder="e.g. name@nirmaan.org"
              helperText="Mandatory work email address"
            />

            {!editingId && (
              <TextField
                label="Password"
                name="password"
                value={form.password}
                onChange={handleChange}
                type="password"
                fullWidth
                size="small"
                required
                helperText="Minimum 6 characters"
              />
            )}

            <FormControl fullWidth size="small" required>
              <InputLabel>Assign Role</InputLabel>
              <Select
                name="role_id"
                value={form.role_id}
                onChange={handleChange}
                label="Assign Role"
              >
                {roles.map((role) => (
                  <MenuItem key={role.id} value={role.id}>
                    {role.name}
                  </MenuItem>
                ))}
                <MenuItem value="__USER_BASED__" sx={{ fontWeight: 700, color: '#0284C7' }}>
                  User-Based
                </MenuItem>
              </Select>
            </FormControl>

            {form.role_id === '__USER_BASED__' && (
              <Box
                sx={{
                  p: 1.5,
                  borderRadius: 2,
                  border: '1px solid #BAE6FD',
                  bgcolor: '#F0F9FF',
                }}
              >
                <FormControl fullWidth size="small" sx={{ mb: isSuperAdmin ? 1.5 : 0 }}>
                  <InputLabel>Base Role (Default Fallback)</InputLabel>
                  <Select
                    value={baseRoleId}
                    onChange={(e) => setBaseRoleId(e.target.value)}
                    label="Base Role (Default Fallback)"
                  >
                    {roles
                      .filter((r) => r.name !== 'Super Admin')
                      .map((role) => (
                        <MenuItem key={role.id} value={role.id}>
                          {role.name}
                        </MenuItem>
                      ))}
                  </Select>
                </FormControl>

                {isSuperAdmin ? (
                  <>
                    <Typography variant="caption" sx={{ fontWeight: 700, color: '#0369A1', display: 'block', mb: 1 }}>
                      User-Based Access Permissions (Allow / Inherit / Deny)
                    </Typography>
                    {dialogPermsLoading ? (
                      <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
                        <CircularProgress size={22} />
                      </Box>
                    ) : (
                      <Box sx={{ maxHeight: 220, overflowY: 'auto', pr: 0.5 }}>
                        {Object.entries(
                          dialogUserPerms.reduce((acc, p) => {
                            if (!acc[p.module]) acc[p.module] = [];
                            acc[p.module].push(p);
                            return acc;
                          }, {})
                        ).map(([mod, perms]) => (
                          <Box key={mod} sx={{ mb: 1.25 }}>
                            <Typography variant="caption" sx={{ fontWeight: 700, color: '#0F172A', display: 'block', mb: 0.5 }}>
                              {mod}
                            </Typography>
                            <Stack spacing={0.5}>
                              {perms.map((p) => {
                                const currentVal = p.overrideStatus || 'inherit';
                                return (
                                  <Stack
                                    key={p.id}
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                    sx={{ px: 1, py: 0.4, bgcolor: '#FFFFFF', borderRadius: 1, border: '1px solid #E2E8F0' }}
                                  >
                                    <Typography variant="caption" sx={{ color: '#334155', fontWeight: 500 }}>
                                      {p.action}
                                    </Typography>
                                    <ToggleButtonGroup
                                      size="small"
                                      exclusive
                                      value={currentVal}
                                      onChange={(_, next) => {
                                        if (!next) return;
                                        setDialogUserPerms((prev) =>
                                          prev.map((item) =>
                                            item.id === p.id
                                              ? { ...item, overrideStatus: next === 'inherit' ? null : next }
                                              : item
                                          )
                                        );
                                      }}
                                    >
                                      <ToggleButton value="granted" sx={{ px: 1, py: 0.1, fontSize: '0.68rem', textTransform: 'none' }}>
                                        Allow
                                      </ToggleButton>
                                      <ToggleButton value="inherit" sx={{ px: 1, py: 0.1, fontSize: '0.68rem', textTransform: 'none' }}>
                                        Inherit
                                      </ToggleButton>
                                      <ToggleButton value="denied" sx={{ px: 1, py: 0.1, fontSize: '0.68rem', textTransform: 'none' }}>
                                        Deny
                                      </ToggleButton>
                                    </ToggleButtonGroup>
                                  </Stack>
                                );
                              })}
                            </Stack>
                          </Box>
                        ))}
                      </Box>
                    )}
                  </>
                ) : (
                  <Typography variant="caption" sx={{ color: '#0369A1', display: 'block', mt: 0.75 }}>
                    Custom User-Based permission overrides can be configured by a Super Admin.
                  </Typography>
                )}
              </Box>
            )}

            <FormControl fullWidth size="small">
              <InputLabel>Assign Department</InputLabel>
              <Select
                name="department_id"
                value={form.department_id}
                onChange={handleChange}
                label="Assign Department"
              >
                <MenuItem value="">None / Unassigned</MenuItem>
                {departments.map((dept) => (
                  <MenuItem key={dept.id} value={dept.id}>
                    {dept.name} ({dept.code || 'Dept'})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={handleClose} sx={{ textTransform: 'none' }}>Cancel</Button>
          <Button onClick={handleSave} variant="contained" disabled={loading} sx={{ textTransform: 'none', fontWeight: 600 }}>
            {loading ? 'Saving...' : editingId ? 'Save Changes' : 'Create User'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* User Sidebar Access Override Drawer (Super Admin Only) */}
      <Drawer
        anchor="right"
        open={permDrawerOpen}
        onClose={() => setPermDrawerOpen(false)}
        PaperProps={{ sx: { width: { xs: '100%', sm: 440 }, p: 2.5 } }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '1.05rem' }}>
              Sidebar Tab Access
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {permUser?.name} ({permUser?.email}) — Role: {permUser?.role?.name || 'Employee'}
            </Typography>
          </Box>
          <Button size="small" onClick={() => setPermDrawerOpen(false)}>Close</Button>
        </Box>
        <Divider sx={{ mb: 2 }} />
        {permLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
            <CircularProgress />
          </Box>
        ) : (
          <Box sx={{ flexGrow: 1, overflowY: 'auto', pr: 0.5 }}>
            <Stack spacing={1.25}>
              {SIDEBAR_TAB_CONTROLS.map((tab) => {
                const matchingPerms = userDetailedPerms.filter((p) =>
                  tab.permissionKeys.includes(`${p.module}:${p.action}`)
                );
                const isLocked =
                  permUser?.role?.name === 'Super Admin' ||
                  matchingPerms.some((p) => p.source === 'locked');

                const hasGrantedOverride = matchingPerms.some((p) => p.overrideStatus === 'granted');
                const allDeniedOverride =
                  matchingPerms.length > 0 && matchingPerms.every((p) => p.overrideStatus === 'denied');
                const currentOverride = hasGrantedOverride
                  ? 'granted'
                  : allDeniedOverride
                    ? 'denied'
                    : 'inherit';

                const isEffectiveShown =
                  isLocked ||
                  matchingPerms.some((p) =>
                    p.overrideStatus ? p.overrideStatus === 'granted' : p.granted
                  );
                const roleDefaultShown = matchingPerms.some((p) => p.granted);

                return (
                  <Box
                    key={tab.key}
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      p: 1.25,
                      borderRadius: 1.5,
                      border: '1px solid',
                      borderColor: 'divider',
                      bgcolor: isEffectiveShown ? '#F8FAFC' : '#FFFFFF',
                    }}
                  >
                    <Box>
                      <Stack direction="row" spacing={0.75} alignItems="center">
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#0F172A' }}>
                          {tab.label}
                        </Typography>
                        <Chip
                          size="small"
                          label={tab.section}
                          sx={{ height: 18, fontSize: '0.65rem', bgcolor: '#EEF2FF', color: '#4338CA' }}
                        />
                      </Stack>
                      <Typography variant="caption" color="text.secondary">
                        {isEffectiveShown ? 'Visible in sidebar' : 'Hidden from sidebar'} (Role default:{' '}
                        {roleDefaultShown ? 'Shown' : 'Hidden'})
                      </Typography>
                    </Box>
                    {isLocked ? (
                      <Chip icon={<LockIcon />} label="Locked" size="small" />
                    ) : (
                      <ToggleButtonGroup
                        size="small"
                        exclusive
                        value={currentOverride}
                        onChange={(_, val) => handleSidebarTabOverrideChange(tab.permissionKeys, val)}
                      >
                        <ToggleButton value="inherit" sx={{ textTransform: 'none', px: 1 }}>
                          Role
                        </ToggleButton>
                        <ToggleButton value="granted" color="success" sx={{ textTransform: 'none', px: 1 }}>
                          Show
                        </ToggleButton>
                        <ToggleButton value="denied" color="error" sx={{ textTransform: 'none', px: 1 }}>
                          Hide
                        </ToggleButton>
                      </ToggleButtonGroup>
                    )}
                  </Box>
                );
              })}
            </Stack>
          </Box>
        )}
        <Divider sx={{ my: 2 }} />
        <Button
          variant="contained"
          fullWidth
          disabled={permLoading || permSaving || permUser?.role?.name === 'Super Admin'}
          onClick={handleSaveUserOverrides}
          sx={{ textTransform: 'none', fontWeight: 700 }}
        >
          {permSaving ? 'Saving Sidebar Access...' : 'Save Sidebar Access'}
        </Button>
      </Drawer>

      {/* Success Snackbar */}
      <Snackbar
        open={!!success}
        autoHideDuration={4000}
        onClose={() => setSuccess('')}
      >
        <Alert severity="success">{success}</Alert>
      </Snackbar>
    </Box>
  );
}


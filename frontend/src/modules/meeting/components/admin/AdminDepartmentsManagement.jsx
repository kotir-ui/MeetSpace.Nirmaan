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
  Stack,
  Typography,
  InputAdornment,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  CorporateFare as DeptIcon,
  Search as SearchIcon,
  Clear as ClearIcon,
} from '@mui/icons-material';
import api from '../../../../api/client.js';

const DEFAULT_DEPARTMENTS = [
  { id: 1, name: 'Engineering', code: 'ENG', description: 'Software and hardware engineering', status: 'active' },
  { id: 2, name: 'Human Resources', code: 'HR', description: 'Human resources and talent management', status: 'active' },
  { id: 3, name: 'Marketing', code: 'MKT', description: 'Brand and digital marketing', status: 'active' },
  { id: 4, name: 'Sales & Business', code: 'SALES', description: 'Sales and business development', status: 'active' },
  { id: 5, name: 'Finance & Accounts', code: 'FIN', description: 'Financial planning and accounts', status: 'active' },
  { id: 6, name: 'Operations & Facilities', code: 'OPS', description: 'Operations and facility management', status: 'active' },
  { id: 7, name: 'Information Technology', code: 'IT', description: 'IT infrastructure and support', status: 'active' },
  { id: 8, name: 'Product Management', code: 'PM', description: 'Product design and strategy', status: 'active' },
  { id: 9, name: 'Management / Executive', code: 'EXEC', description: 'Executive leadership and management', status: 'active' },
];

export default function AdminDepartmentsManagement() {
  const [departments, setDepartments] = useState(DEFAULT_DEPARTMENTS);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [headFilter, setHeadFilter] = useState('ALL');
  const [form, setForm] = useState({
    name: '',
    code: '',
    description: '',
    department_head_id: '',
    email: '',
  });

  useEffect(() => {
    fetchDepartments();
    fetchUsers();
  }, []);

  // Filtered departments calculation
  const filteredDepartments = departments.filter((dept) => {
    const headUser = users.find((u) => u.id === dept.department_head_id) || dept.head;
    const headName = headUser?.name || `${headUser?.first_name || ''} ${headUser?.last_name || ''}`.trim() || headUser?.email || '';

    const name = dept.name || '';
    const code = dept.code || '';
    const desc = dept.description || '';
    const email = dept.email || '';
    const searchLower = searchTerm.toLowerCase().trim();

    const matchesSearch =
      !searchLower ||
      name.toLowerCase().includes(searchLower) ||
      code.toLowerCase().includes(searchLower) ||
      desc.toLowerCase().includes(searchLower) ||
      email.toLowerCase().includes(searchLower) ||
      headName.toLowerCase().includes(searchLower);

    if (!matchesSearch) return false;

    if (headFilter === 'WITH_HEAD') {
      if (!dept.department_head_id && !dept.head) return false;
    } else if (headFilter === 'WITHOUT_HEAD') {
      if (dept.department_head_id || dept.head) return false;
    }

    return true;
  });

  const fetchDepartments = async () => {
    try {
      setLoading(true);
      const response = await api.get('/departments');
      const data = response.data?.data || (Array.isArray(response.data) ? response.data : []);
      if (data && data.length > 0) {
        setDepartments(data);
      } else {
        setDepartments(DEFAULT_DEPARTMENTS);
      }
    } catch (err) {
      console.error('Failed to fetch departments:', err);
      setDepartments(DEFAULT_DEPARTMENTS);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await api.get('/users');
      const data = response.data?.data || (Array.isArray(response.data) ? response.data : []);
      setUsers(data);
    } catch (err) {
      console.error('Failed to fetch users', err);
      setUsers([]);
    }
  };

  const handleOpen = (dept = null) => {
    if (dept) {
      setEditingId(dept.id);
      setForm({
        name: dept.name || '',
        code: dept.code || '',
        description: dept.description || '',
        department_head_id: dept.department_head_id || dept.head?.id || '',
        email: dept.email || '',
      });
    } else {
      setEditingId(null);
      setForm({
        name: '',
        code: '',
        description: '',
        department_head_id: '',
        email: '',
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
    setForm((prev) => {
      const updated = { ...prev, [name]: value };
      // Auto-suggest code if typing name and code wasn't manually set
      if (name === 'name' && !editingId && (!prev.code || prev.code === prev.name.slice(0, 4).toUpperCase())) {
        updated.code = value.trim().slice(0, 5).toUpperCase().replace(/[^A-Z0-9]/g, '');
      }
      return updated;
    });
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      setError('');

      // Validation
      if (!form.name || !form.name.trim()) {
        setError('Department name is required');
        setLoading(false);
        return;
      }

      const deptCode = form.code?.trim() || form.name.trim().slice(0, 5).toUpperCase().replace(/[^A-Z0-9]/g, '') || 'DEPT';

      const payload = {
        name: form.name.trim(),
        code: deptCode,
        description: form.description || null,
        email: form.email || null,
        department_head_id: form.department_head_id ? parseInt(form.department_head_id) : null,
      };

      if (editingId) {
        await api.put(`/departments/${editingId}`, payload);
        setSuccess('Department updated successfully');
      } else {
        await api.post('/departments', payload);
        setSuccess('Department created successfully');
      }

      handleClose();
      fetchDepartments();
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || 'Failed to save department');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this department?'))
      return;

    try {
      setLoading(true);
      await api.delete(`/departments/${id}`);
      setSuccess('Department deleted successfully');
      fetchDepartments();
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || 'Failed to delete department');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Card elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
        <CardHeader
          title={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <DeptIcon color="primary" sx={{ fontSize: 18 }} />
              <Typography variant="subtitle2" sx={{ fontWeight: 600, fontSize: { xs: '0.82rem', sm: '0.875rem' } }}>
                Department Management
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
                placeholder="Search by department name, code, head, or description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                size="small"
                sx={{
                  flex: { xs: '1 1 100%', sm: '1 1 260px' },
                  minWidth: { xs: '100%', sm: 220 },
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
                  minWidth: { xs: '100%', sm: 180 },
                  bgcolor: 'background.paper',
                  borderRadius: 1,
                }}
              >
                <InputLabel>Head Assignment</InputLabel>
                <Select
                  value={headFilter}
                  onChange={(e) => setHeadFilter(e.target.value)}
                  label="Head Assignment"
                >
                  <MenuItem value="ALL">All Departments</MenuItem>
                  <MenuItem value="WITH_HEAD">With Head Assigned</MenuItem>
                  <MenuItem value="WITHOUT_HEAD">Unassigned Head</MenuItem>
                </Select>
              </FormControl>

              <Button
                variant="contained"
                size="small"
                startIcon={<AddIcon />}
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
                Add Department
              </Button>

              {(searchTerm || headFilter !== 'ALL') && (
                <Button
                  size="small"
                  variant="outlined"
                  color="inherit"
                  startIcon={<ClearIcon fontSize="small" />}
                  onClick={() => {
                    setSearchTerm('');
                    setHeadFilter('ALL');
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
                Showing <strong>{filteredDepartments.length}</strong> of {departments.length} departments
              </Typography>
              {(searchTerm || headFilter !== 'ALL') && (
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
                  <TableCell sx={{ fontWeight: 600 }}>Code</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Department Name</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Department Head</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Description</TableCell>
                  <TableCell sx={{ fontWeight: 600 }} align="center">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredDepartments.map((dept, index) => {
                  const headUser = users.find((u) => u.id === dept.department_head_id) || dept.head;
                  const headName = headUser?.name || `${headUser?.first_name || ''} ${headUser?.last_name || ''}`.trim() || headUser?.email || '-';

                  return (
                    <TableRow key={dept.id} hover>
                      <TableCell align="center" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                        {index + 1}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={dept.code || 'DEPT'}
                          size="small"
                          color="primary"
                          variant="outlined"
                          sx={{ fontWeight: 700, fontFamily: 'monospace' }}
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {dept.name}
                        </Typography>
                        {dept.email && (
                          <Typography variant="caption" color="text.secondary">
                            {dept.email}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {headName}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {dept.description || '-'}
                        </Typography>
                      </TableCell>
                      <TableCell align="center">
                        <Tooltip title="Edit Department">
                          <IconButton
                            size="small"
                            onClick={() => handleOpen(dept)}
                            color="primary"
                          >
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete Department">
                          <IconButton
                            size="small"
                            onClick={() => handleDelete(dept.id)}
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

          {departments.length === 0 && !loading && (
            <Alert severity="info" sx={{ mt: 2 }}>No departments found. Click "Add Department" to create one.</Alert>
          )}

          {departments.length > 0 && filteredDepartments.length === 0 && !loading && (
            <Alert
              severity="info"
              sx={{ mt: 2 }}
              action={
                <Button
                  color="inherit"
                  size="small"
                  onClick={() => {
                    setSearchTerm('');
                    setHeadFilter('ALL');
                  }}
                >
                  Clear Filters
                </Button>
              }
            >
              No departments match the selected filters.
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>
          {editingId ? 'Edit Department' : 'Create New Department'}
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Department Name"
              name="name"
              value={form.name}
              onChange={handleChange}
              fullWidth
              size="small"
              required
              placeholder="e.g. Human Resources, Engineering"
            />

            <TextField
              label="Department Code"
              name="code"
              value={form.code}
              onChange={handleChange}
              fullWidth
              size="small"
              required
              placeholder="e.g. HR, ENG, SALES"
              helperText="Short uppercase code for this department"
            />

            <FormControl fullWidth size="small">
              <InputLabel>Department Head (Optional)</InputLabel>
              <Select
                name="department_head_id"
                value={form.department_head_id}
                onChange={handleChange}
                label="Department Head (Optional)"
              >
                <MenuItem value="">None / Unassigned</MenuItem>
                {users.map((u) => (
                  <MenuItem key={u.id} value={u.id}>
                    {u.name || `${u.first_name || ''} ${u.last_name || ''}`.trim() || u.email} ({u.email})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              label="Department Email (Optional)"
              name="email"
              value={form.email}
              onChange={handleChange}
              fullWidth
              size="small"
              type="email"
              placeholder="e.g. hr@nirmaan.org"
            />

            <TextField
              label="Description (Optional)"
              name="description"
              value={form.description}
              onChange={handleChange}
              fullWidth
              multiline
              rows={3}
              size="small"
              placeholder="Brief summary of this department's role"
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={handleClose} sx={{ textTransform: 'none' }}>Cancel</Button>
          <Button onClick={handleSave} variant="contained" disabled={loading} sx={{ textTransform: 'none', fontWeight: 600 }}>
            {loading ? 'Saving...' : editingId ? 'Save Changes' : 'Create Department'}
          </Button>
        </DialogActions>
      </Dialog>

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


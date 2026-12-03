import { Navigate } from 'react-router-dom';
import { Box, Typography } from '@mui/material';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children, roles, permission, anyPermissions }) {
  const { user, isSuperAdmin, hasPermission } = useAuth();

  if (!user) {
    return <Navigate to="/" replace />;
  }

  let allowed = true;
  if (permission) {
    allowed = isSuperAdmin || hasPermission(permission);
  } else if (Array.isArray(anyPermissions) && anyPermissions.length > 0) {
    allowed = isSuperAdmin || anyPermissions.some((p) => hasPermission(p));
  } else if (roles) {
    allowed = roles.includes(user.role);
  }

  if (!allowed) {
    return (
      <Box sx={{ p: 4 }}>
        <Typography variant="h5" color="error">
          Access Denied
        </Typography>
        <Typography color="text.secondary">
          You do not have permission to view this page.
        </Typography>
      </Box>
    );
  }

  return children;
}

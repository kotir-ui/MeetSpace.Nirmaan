import db from '../models/index.js';
import { hasPermission } from '../middleware/authorization.js';
import ActivityLog from '../models/ActivityLog.js';

const { User, Role, Department, Permission, RolePermission, UserPermission } = db;

// Get all users with optional filtering
export const getAllUsers = async (req, res) => {
  try {
    const { status, department_id, role_id, search } = req.query;

    // Build where clause for filtering
    const where = {};
    if (status) where.status = status;
    if (department_id) where.department_id = department_id;
    if (role_id) where.role_id = role_id;

    // Search by name or email
    if (search) {
      const { Op } = await import('sequelize');
      where[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
        { employee_id: { [Op.like]: `%${search}%` } },
      ];
    }

    const users = await User.findAll({
      where,
      attributes: {
        exclude: ['password'],
      },
      include: [
        { model: Role, as: 'role', attributes: ['id', 'name'] },
        { model: Department, as: 'departmentGroup', attributes: ['id', 'name'] },
        { model: User, as: 'manager', attributes: ['id', 'name', 'email'] },
        { model: User, as: 'departmentHead', attributes: ['id', 'name', 'email'] },
      ],
      order: [['created_at', 'DESC']],
    });

    res.status(200).json({
      success: true,
      message: 'Users retrieved successfully',
      data: users,
      count: users.length,
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving users',
      error: error.message,
    });
  }
};

// Get single user by ID
export const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByPk(id, {
      attributes: {
        exclude: ['password'],
      },
      include: [
        { model: Role, as: 'role', attributes: ['id', 'name'] },
        { model: Department, as: 'departmentGroup', attributes: ['id', 'name', 'code'] },
        { model: User, as: 'manager', attributes: ['id', 'name', 'email'] },
        { model: User, as: 'departmentHead', attributes: ['id', 'name', 'email'] },
      ],
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'User retrieved successfully',
      data: user,
    });
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving user',
      error: error.message,
    });
  }
};

// Create new user
export const createUser = async (req, res) => {
  try {
    const {
      employee_id,
      name,
      email,
      mobile,
      designation,
      password,
      role_id,
      department_id,
      manager_id,
      department_head_id,
      joining_date,
      profile_image,
    } = req.body;

    // Validation
    if (!employee_id || !name || !email || !password || !role_id) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: employee_id, name, email, password, role_id',
      });
    }

    // Check if employee_id or email already exists
    const { Op } = await import('sequelize');
    const existingUser = await User.findOne({
      where: { [Op.or]: [{ employee_id }, { email }] },
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: existingUser.employee_id === employee_id
          ? 'Employee ID already exists'
          : 'Email already exists',
      });
    }

    // Verify role exists
    const role = await Role.findByPk(role_id);
    if (!role) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role_id',
      });
    }

    // Verify department exists if provided
    if (department_id) {
      const department = await Department.findByPk(department_id);
      if (!department) {
        return res.status(400).json({
          success: false,
          message: 'Invalid department_id',
        });
      }
    }

    // Create user
    const newUser = await User.create({
      employee_id,
      name,
      email,
      mobile,
      designation,
      password,
      role_id,
      department_id: department_id || null,
      manager_id: manager_id || null,
      department_head_id: department_head_id || null,
      joining_date: joining_date || new Date(),
      profile_image: profile_image || null,
      status: 'active',
      password_status: 'set',
    });

    // Log activity
    await ActivityLog.create({
      user_id: req.user?.id,
      action: 'USER_CREATE',
      entity: 'User',
      details: `Created new user: ${newUser.name} (${newUser.email}) (ID: ${newUser.id})`,
      ip_address: req.ip,
    });

    // Return user without password
    const userResponse = await User.findByPk(newUser.id, {
      attributes: { exclude: ['password'] },
      include: [
        { model: Role, as: 'role', attributes: ['id', 'name'] },
        { model: Department, as: 'departmentGroup', attributes: ['id', 'name'] },
      ],
    });

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: userResponse,
    });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating user',
      error: error.message,
    });
  }
};

// Update user
export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      email,
      mobile,
      designation,
      role_id,
      department_id,
      manager_id,
      department_head_id,
      joining_date,
      profile_image,
    } = req.body;

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // If email is being updated, check for uniqueness
    if (email && email !== user.email) {
      const existingEmail = await User.findOne({ where: { email } });
      if (existingEmail) {
        return res.status(409).json({
          success: false,
          message: 'Email already exists',
        });
      }
    }

    // Verify role exists if changing
    if (role_id && role_id !== user.role_id) {
      const role = await Role.findByPk(role_id);
      if (!role) {
        return res.status(400).json({
          success: false,
          message: 'Invalid role_id',
        });
      }
    }

    // Verify department exists if provided
    if (department_id && department_id !== user.department_id) {
      const department = await Department.findByPk(department_id);
      if (!department) {
        return res.status(400).json({
          success: false,
          message: 'Invalid department_id',
        });
      }
    }

    // Update user
    await user.update({
      name: name || user.name,
      email: email || user.email,
      mobile: mobile || user.mobile,
      designation: designation || user.designation,
      role_id: role_id || user.role_id,
      department_id: department_id !== undefined ? department_id : user.department_id,
      manager_id: manager_id !== undefined ? manager_id : user.manager_id,
      department_head_id: department_head_id !== undefined ? department_head_id : user.department_head_id,
      joining_date: joining_date || user.joining_date,
      profile_image: profile_image !== undefined ? profile_image : user.profile_image,
    });

    // Log activity
    await ActivityLog.create({
      user_id: req.user?.id,
      action: 'USER_UPDATE',
      entity: 'User',
      details: `Updated user: ${user.name} (${user.email}) (ID: ${user.id})`,
      ip_address: req.ip,
    });

    const updatedUser = await User.findByPk(id, {
      attributes: { exclude: ['password'] },
      include: [
        { model: Role, as: 'role', attributes: ['id', 'name'] },
        { model: Department, as: 'departmentGroup', attributes: ['id', 'name'] },
      ],
    });

    res.status(200).json({
      success: true,
      message: 'User updated successfully',
      data: updatedUser,
    });
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating user',
      error: error.message,
    });
  }
};

// Change user status (activate/deactivate/suspend/lock)
export const changeUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reason } = req.body;

    if (!['active', 'inactive', 'suspended', 'locked'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be one of: active, inactive, suspended, locked',
      });
    }

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const oldStatus = user.status;
    await user.update({ status });

    // Log activity with reason
    await ActivityLog.create({
      user_id: req.user?.id,
      action: 'USER_STATUS_CHANGE',
      entity: 'User',
      details: `Changed user status from '${oldStatus}' to '${status}'${reason ? ': ' + reason : ''} (ID: ${user.id})`,
      ip_address: req.ip,
    });

    res.status(200).json({
      success: true,
      message: `User status changed to ${status}`,
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        status: user.status,
      },
    });
  } catch (error) {
    console.error('Error changing user status:', error);
    res.status(500).json({
      success: false,
      message: 'Error changing user status',
      error: error.message,
    });
  }
};

// Delete user (soft delete pattern - check for dependencies)
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Check if user is a department head or manager for active departments/users
    const [isHead, isDeputy, isManager, isOrganizerOfBookings] = await Promise.all([
      Department.count({ where: { department_head_id: id, status: 'active' } }),
      Department.count({ where: { deputy_id: id, status: 'active' } }),
      User.count({ where: { manager_id: id, status: 'active' } }),
      // Import MeetingBooking if needed - placeholder for now
      0,
    ]);

    const dependencies = [];
    if (isHead > 0) dependencies.push(`${isHead} active department(s) as head`);
    if (isDeputy > 0) dependencies.push(`${isDeputy} active department(s) as deputy`);
    if (isManager > 0) dependencies.push(`${isManager} active user(s) as manager`);
    if (isOrganizerOfBookings > 0) dependencies.push('active meeting bookings as organizer');

    if (dependencies.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Cannot delete user with active dependencies',
        dependencies,
      });
    }

    // Log activity before delete
    await ActivityLog.create({
      user_id: req.user?.id,
      action: 'USER_DELETE',
      entity: 'User',
      details: `Deleted user: ${user.name} (${user.email}) (ID: ${user.id})`,
      ip_address: req.ip,
    });

    await user.destroy();

    res.status(200).json({
      success: true,
      message: 'User deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting user',
      error: error.message,
    });
  }
};

// Get user access preview (show all permissions for a user)
export const getUserAccessPreview = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByPk(id, {
      attributes: { exclude: ['password'] },
      include: [
        { model: Role, as: 'role', attributes: ['id', 'name'] },
      ],
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Get effective permissions using authorization middleware logic
    const { getEffectivePermissions } = await import('../middleware/authorization.js');
    const [effectivePermissions, allPermissions, userOverrides] = await Promise.all([
      getEffectivePermissions(user.id),
      Permission.findAll({ order: [['module', 'ASC'], ['action', 'ASC']] }),
      UserPermission.findAll({ where: { user_id: user.id } }),
    ]);

    const overrideMap = new Map(userOverrides.map((o) => [o.permission_id, o.status]));
    const effectiveMap = new Map((effectivePermissions || []).map((p) => [`${p.module}:${p.action}`, p]));

    const detailed = allPermissions.map((p) => {
      const key = `${p.module}:${p.action}`;
      const eff = effectiveMap.get(key);
      return {
        id: p.id,
        module: p.module,
        action: p.action,
        description: p.description,
        granted: user.role?.name === 'Super Admin' ? true : eff?.status === 'granted',
        source: user.role?.name === 'Super Admin' ? 'locked' : (overrideMap.has(p.id) ? 'user' : 'role'),
        overrideStatus: overrideMap.get(p.id) || null,
      };
    });

    res.status(200).json({
      success: true,
      message: 'User access preview retrieved',
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
        },
        permissions: effectivePermissions,
        detailedPermissions: detailed,
      },
    });
  } catch (error) {
    console.error('Error fetching user access preview:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving user access',
      error: error.message,
    });
  }
};

// Super Admin: Get all permissions grouped/listed with granted status for a role
export const getRolePermissions = async (req, res) => {
  try {
    const { id } = req.params;
    const role = await Role.findByPk(id);
    if (!role) {
      return res.status(404).json({ success: false, message: 'Role not found' });
    }

    const [allPermissions, rolePerms] = await Promise.all([
      Permission.findAll({ order: [['module', 'ASC'], ['action', 'ASC']] }),
      RolePermission.findAll({ where: { role_id: id } }),
    ]);

    const grantedSet = new Set(
      rolePerms.filter((rp) => rp.status === 'granted').map((rp) => rp.permission_id)
    );

    const isSuperAdminRole = role.name === 'Super Admin';
    const permissions = allPermissions.map((p) => ({
      id: p.id,
      module: p.module,
      action: p.action,
      key: `${p.module}:${p.action}`,
      description: p.description,
      granted: isSuperAdminRole ? true : grantedSet.has(p.id),
      locked: isSuperAdminRole,
    }));

    const grouped = permissions.reduce((acc, p) => {
      if (!acc[p.module]) acc[p.module] = [];
      acc[p.module].push(p);
      return acc;
    }, {});

    res.status(200).json({
      success: true,
      data: {
        role: { id: role.id, name: role.name, description: role.description, locked: isSuperAdminRole },
        permissions,
        grouped,
      },
    });
  } catch (error) {
    console.error('Error fetching role permissions:', error);
    res.status(500).json({ success: false, message: 'Error retrieving role permissions', error: error.message });
  }
};

// Super Admin: Bulk update role_permissions for Admin, Portal Admin, Manager, or Employee
export const updateRolePermissions = async (req, res) => {
  try {
    const { id } = req.params;
    const { permissionIds = [] } = req.body;

    const role = await Role.findByPk(id);
    if (!role) {
      return res.status(404).json({ success: false, message: 'Role not found' });
    }

    if (role.name === 'Super Admin') {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Super Admin permissions are immutable and cannot be modified.',
      });
    }

    const validPerms = await Permission.findAll({ attributes: ['id'] });
    const validIdSet = new Set(validPerms.map((p) => p.id));
    const filteredIds = Array.from(new Set(permissionIds.map((pid) => parseInt(pid, 10)).filter((pid) => validIdSet.has(pid))));

    await RolePermission.destroy({ where: { role_id: role.id } });
    if (filteredIds.length > 0) {
      await RolePermission.bulkCreate(
        filteredIds.map((pid) => ({
          role_id: role.id,
          permission_id: pid,
          status: 'granted',
        }))
      );
    }

    await ActivityLog.create({
      user_id: req.user?.id,
      action: 'ROLE_PERMISSIONS_UPDATED',
      entity: 'Role',
      details: `Super Admin updated permissions for role ${role.name} (${filteredIds.length} granted)`,
      ip_address: req.ip,
    });

    res.status(200).json({
      success: true,
      message: `Updated ${filteredIds.length} permissions for ${role.name}`,
      data: { roleId: role.id, grantedCount: filteredIds.length },
    });
  } catch (error) {
    console.error('Error updating role permissions:', error);
    res.status(500).json({ success: false, message: 'Error updating role permissions', error: error.message });
  }
};

// Super Admin: Grant or revoke individual UserPermission overrides for a user
export const updateUserPermissions = async (req, res) => {
  try {
    const { id } = req.params;
    const { overrides = [] } = req.body; // [{ permissionId, status: 'granted' | 'denied' | 'inherit' }]

    const targetUser = await User.findByPk(id, {
      include: [{ model: Role, as: 'role', attributes: ['id', 'name'] }],
    });
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (targetUser.role?.name === 'Super Admin') {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Super Admin user permissions are immutable and cannot be revoked.',
      });
    }

    for (const item of overrides) {
      const permId = parseInt(item.permissionId || item.permission_id, 10);
      if (!permId) continue;

      if (!item.status || item.status === 'inherit') {
        await UserPermission.destroy({ where: { user_id: targetUser.id, permission_id: permId } });
      } else if (['granted', 'denied'].includes(item.status)) {
        const existing = await UserPermission.findOne({
          where: { user_id: targetUser.id, permission_id: permId },
        });
        if (existing) {
          await existing.update({ status: item.status });
        } else {
          await UserPermission.create({
            user_id: targetUser.id,
            permission_id: permId,
            status: item.status,
          });
        }
      }
    }

    await ActivityLog.create({
      user_id: req.user?.id,
      action: 'USER_PERMISSIONS_UPDATED',
      entity: 'User',
      details: `Super Admin updated permission overrides for user ${targetUser.email}`,
      ip_address: req.ip,
    });

    const { getEffectivePermissionKeys } = await import('../middleware/authorization.js');
    const effectiveKeys = await getEffectivePermissionKeys(targetUser.id);

    res.status(200).json({
      success: true,
      message: `Updated permission overrides for ${targetUser.name}`,
      data: { userId: targetUser.id, effectivePermissions: effectiveKeys },
    });
  } catch (error) {
    console.error('Error updating user permissions:', error);
    res.status(500).json({ success: false, message: 'Error updating user permissions', error: error.message });
  }
};

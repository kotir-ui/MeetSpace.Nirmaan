import { Router } from 'express';
import { getSettings, updateSettings } from '../controllers/settingsController.js';
import { authenticate } from '../middleware/auth.js';
import { requirePermission } from '../middleware/authorization.js';

const router = Router();

router.use(authenticate);
router.get('/', getSettings);
router.put('/', requirePermission('Settings', 'Edit'), updateSettings);

export default router;

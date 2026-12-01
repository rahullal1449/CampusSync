import express from 'express';
import { getHealthCheck, getPublicStats } from '../controllers/testController.js';

const router = express.Router();

// GET /api/health
router.get('/health', getHealthCheck);

// GET /api/public-stats
router.get('/public-stats', getPublicStats);

export default router;

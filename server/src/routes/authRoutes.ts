import { Router } from 'express';
import { handleGoogleLogin, handleAppleLogin, handleCompleteProfile } from '../controllers/authController';

const router = Router();

// POST /api/auth/google
router.post('/google', handleGoogleLogin);

// POST /api/auth/apple
router.post('/apple', handleAppleLogin);

// POST /api/auth/complete-profile
router.post('/complete-profile', handleCompleteProfile);

export default router;

import { Router } from 'express';
import llmController from '../controllers/llmController';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

router.post('/temperature', asyncHandler((req, res) => llmController.temperaturePlayground(req, res)));
router.post('/hallucination', asyncHandler((req, res) => llmController.hallucinationLab(req, res)));
router.post('/context-chat', asyncHandler((req, res) => llmController.contextChat(req, res)));
router.post('/prompt-sensitivity', asyncHandler((req, res) => llmController.promptSensitivity(req, res)));
router.post('/tokens', asyncHandler((req, res) => llmController.tokenVisualization(req, res)));
router.get('/health', asyncHandler((req, res) => llmController.health(req, res)));

export default router;

import { Request, Response, Router } from 'express';
import llmController from '../controllers/llmController';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

router.post('/temperature', asyncHandler((req: Request, res: Response) => llmController.temperaturePlayground(req, res)));
router.post('/hallucination', asyncHandler((req: Request, res: Response) => llmController.hallucinationLab(req, res)));
router.post('/context-chat', asyncHandler((req: Request, res: Response) => llmController.contextChat(req, res)));
router.post('/prompt-sensitivity', asyncHandler((req: Request, res: Response) => llmController.promptSensitivity(req, res)));
router.post('/tokens', asyncHandler((req: Request, res: Response) => llmController.tokenVisualization(req, res)));
router.get('/health', asyncHandler((req: Request, res: Response) => llmController.health(req, res)));

export default router;

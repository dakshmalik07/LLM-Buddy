import { Router, Request, Response } from 'express';
import agentController from '../controllers/agentController';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

router.post('/chat', asyncHandler((req: Request, res: Response) => agentController.chat(req, res)));
router.get('/tools', (req: Request, res: Response) => agentController.getTools(req, res));
router.get('/session/:sessionId', (req: Request, res: Response) => agentController.getSession(req, res));
router.delete('/session/:sessionId', (req: Request, res: Response) => agentController.deleteSession(req, res));

export default router;

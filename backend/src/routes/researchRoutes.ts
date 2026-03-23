/**
 * ═══════════════════════════════════════════════════════════════════
 *  RESEARCH ROUTES
 * ═══════════════════════════════════════════════════════════════════
 *
 *  All routes under /api/research.
 *
 *  ROUTE MAP:
 *  POST   /api/research/chat              → Run research agent
 *  GET    /api/research/tools             → List all tools
 *  PATCH  /api/research/tools/:name       → Enable/disable tool
 *  DELETE /api/research/tools/:name       → Remove tool
 *  POST   /api/research/rag/ingest        → Upload document
 *  GET    /api/research/rag/docs          → List documents
 *  DELETE /api/research/rag/docs/:id      → Delete document
 *  DELETE /api/research/session/:sessionId → Clear session
 * ═══════════════════════════════════════════════════════════════════
 */

import { Router, Request, Response } from 'express';
import researchController from '../controllers/researchController';
import { asyncHandler } from '../middleware/errorHandler';

// Import the RAG tool so it auto-registers in the tool registry
import '../tools/ragTool';

const router = Router();

// ─── Agent Chat ──────────────────────────────────────────────────
router.post('/chat', asyncHandler((req: Request, res: Response) =>
    researchController.chat(req, res)
));

// ─── Tool Registry ───────────────────────────────────────────────
router.get('/tools', (req: Request, res: Response) =>
    researchController.getTools(req, res)
);

router.patch('/tools/:name', (req: Request, res: Response) =>
    researchController.toggleTool(req, res)
);

router.delete('/tools/:name', (req: Request, res: Response) =>
    researchController.deleteTool(req, res)
);

// ─── RAG Document Management ────────────────────────────────────
router.post('/rag/ingest', asyncHandler((req: Request, res: Response) =>
    researchController.ingestDocument(req, res)
));

router.get('/rag/docs', (req: Request, res: Response) =>
    researchController.getDocuments(req, res)
);

router.delete('/rag/docs/:id', (req: Request, res: Response) =>
    researchController.deleteDocument(req, res)
);

// ─── Session Management ─────────────────────────────────────────
router.delete('/session/:sessionId', (req: Request, res: Response) =>
    researchController.deleteSession(req, res)
);

export default router;

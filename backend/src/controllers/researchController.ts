/**
 * ═══════════════════════════════════════════════════════════════════
 *  RESEARCH CONTROLLER
 * ═══════════════════════════════════════════════════════════════════
 *
 *  WHAT IT DOES:
 *  Handles HTTP requests for the research agent endpoints.
 *  Each method validates the request, calls the appropriate service,
 *  and returns a structured JSON response.
 *
 *  This is the standard Express controller pattern:
 *    Route → Controller → Service → Response
 *
 *  ENDPOINTS HANDLED:
 *    POST /api/research/chat           → Run the research agent
 *    GET  /api/research/tools          → List all registered tools
 *    PATCH /api/research/tools/:name   → Enable/disable a tool
 *    DELETE /api/research/tools/:name  → Unregister a tool
 *    POST /api/research/rag/ingest     → Upload a document
 *    GET  /api/research/rag/docs       → List ingested documents
 *    DELETE /api/research/rag/docs/:id → Delete a document
 * ═══════════════════════════════════════════════════════════════════
 */

import { Request, Response } from 'express';
import { runResearchAgent, clearResearchSession } from '../agents/researchAgent';
import toolRegistry from '../agents/toolRegistry';
import ragService from '../services/ragService';

export class ResearchController {

    // ─── AGENT CHAT ──────────────────────────────────────────────
    /**
     * POST /api/research/chat
     * Body: { message: string, sessionId: string }
     *
     * Runs the full Plan → Execute → Reflect loop and returns
     * the trace steps, final answer, plan, reflection, and timing.
     */
    async chat(req: Request, res: Response): Promise<void> {
        const { message, sessionId } = req.body;

        if (!message || !sessionId) {
            res.status(400).json({
                success: false,
                error: 'message and sessionId are required',
            });
            return;
        }

        try {
            const result = await runResearchAgent(sessionId, message);
            res.json({ success: true, data: result });
        } catch (error: any) {
            console.error('[ERROR] Research agent failed:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Research agent failed to respond',
            });
        }
    }

    // ─── TOOL REGISTRY ───────────────────────────────────────────

    /**
     * GET /api/research/tools
     *
     * Returns all registered tools with their enabled/disabled status.
     * The frontend uses this to render the tool registry panel.
     */
    getTools(_req: Request, res: Response): void {
        const tools = toolRegistry.getToolInfoList();
        res.json({
            success: true,
            data: {
                tools,
                count: tools.length,
                enabledCount: tools.filter(t => t.enabled).length,
            },
        });
    }

    /**
     * PATCH /api/research/tools/:name
     * Body: { enabled: boolean }
     *
     * Toggle a tool on or off. When disabled, the LLM won't see it
     * in its available tools list and can't call it.
     */
    toggleTool(req: Request, res: Response): void {
        const { name } = req.params;
        const { enabled } = req.body;

        if (typeof enabled !== 'boolean') {
            res.status(400).json({
                success: false,
                error: '"enabled" must be a boolean',
            });
            return;
        }

        const success = toolRegistry.setEnabled(name, enabled);
        if (!success) {
            res.status(404).json({
                success: false,
                error: `Tool "${name}" not found`,
            });
            return;
        }

        res.json({
            success: true,
            message: `Tool "${name}" ${enabled ? 'enabled' : 'disabled'}`,
        });
    }

    /**
     * DELETE /api/research/tools/:name
     *
     * Completely removes a tool from the registry.
     */
    deleteTool(req: Request, res: Response): void {
        const { name } = req.params;
        const existed = toolRegistry.unregister(name);

        if (!existed) {
            res.status(404).json({
                success: false,
                error: `Tool "${name}" not found`,
            });
            return;
        }

        res.json({ success: true, message: `Tool "${name}" removed` });
    }

    // ─── RAG DOCUMENT MANAGEMENT ─────────────────────────────────

    /**
     * POST /api/research/rag/ingest
     * Body: { title: string, content: string }
     *
     * Accepts text content, chunks it, generates embeddings,
     * and stores it in the vector store for future searches.
     */
    async ingestDocument(req: Request, res: Response): Promise<void> {
        const { title, content } = req.body;

        if (!title || !content) {
            res.status(400).json({
                success: false,
                error: 'title and content are required',
            });
            return;
        }

        if (content.length < 10) {
            res.status(400).json({
                success: false,
                error: 'content must be at least 10 characters',
            });
            return;
        }

        try {
            const doc = await ragService.ingest(title, content);
            res.json({
                success: true,
                data: doc,
                message: `Document "${title}" ingested: ${doc.chunkCount} chunks created`,
            });
        } catch (error: any) {
            console.error('[ERROR] RAG ingestion failed:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to ingest document',
            });
        }
    }

    /**
     * GET /api/research/rag/docs
     *
     * Lists all ingested documents with metadata (title, chunk count, etc.)
     */
    getDocuments(_req: Request, res: Response): void {
        const docs = ragService.getDocuments();
        const stats = ragService.getStats();
        res.json({
            success: true,
            data: {
                documents: docs,
                stats,
            },
        });
    }

    /**
     * DELETE /api/research/rag/docs/:id
     *
     * Removes a document and all its chunks/vectors from the store.
     */
    deleteDocument(req: Request, res: Response): void {
        const { id } = req.params;
        const deleted = ragService.deleteDocument(id);

        if (!deleted) {
            res.status(404).json({
                success: false,
                error: `Document "${id}" not found`,
            });
            return;
        }

        res.json({ success: true, message: `Document "${id}" deleted` });
    }

    // ─── SESSION MANAGEMENT ──────────────────────────────────────

    /**
     * DELETE /api/research/session/:sessionId
     */
    deleteSession(req: Request, res: Response): void {
        const { sessionId } = req.params;
        clearResearchSession(sessionId);
        res.json({ success: true, message: `Session ${sessionId} cleared` });
    }
}

export default new ResearchController();

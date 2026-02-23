import { Request, Response } from 'express';
import { runAgent, getSession, clearSession } from '../agents/agentService';
import { TOOL_SCHEMAS } from '../schemas/toolSchemas';

export class AgentController {
    async chat(req: Request, res: Response): Promise<void> {
        const { message, sessionId } = req.body;

        if (!message || !sessionId) {
            res.status(400).json({ success: false, error: 'message and sessionId are required' });
            return;
        }

        try {
            const result = await runAgent(sessionId, message);
            res.json({ success: true, data: result });
        } catch (error: any) {
            console.error('[ERROR] Agent chat failed:', error);
            res.status(500).json({ success: false, error: error.message || 'Agent failed to respond' });
        }
    }

    getTools(_req: Request, res: Response): void {
        res.json({
            success: true,
            data: {
                tools: TOOL_SCHEMAS,
                count: TOOL_SCHEMAS.length,
            },
        });
    }

    getSession(req: Request, res: Response): void {
        const { sessionId } = req.params;
        const session = getSession(sessionId);
        res.json({
            success: true,
            data: {
                sessionId,
                messageCount: session.messages.length,
                messages: session.messages,
                createdAt: session.createdAt,
                lastActivity: session.lastActivity,
            },
        });
    }

    deleteSession(req: Request, res: Response): void {
        const { sessionId } = req.params;
        clearSession(sessionId);
        res.json({ success: true, message: `Session ${sessionId} cleared` });
    }
}

export default new AgentController();

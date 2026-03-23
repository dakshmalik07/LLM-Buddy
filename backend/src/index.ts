import express, { Application } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import llmRoutes from './routes/llmRoutes';
import agentRoutes from './routes/agentRoutes';
import researchRoutes from './routes/researchRoutes';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

dotenv.config();

const app: Application = express();
const PORT = process.env.PORT || 3001;

app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
}));
app.use(express.json({ limit: '10mb' }));  // Increased for RAG document uploads
app.use(express.urlencoded({ extended: true }));

app.use('/api', llmRoutes);
app.use('/api/agent', agentRoutes);
app.use('/api/research', researchRoutes);

app.get('/', (_req, res) => {
    res.json({
        success: true,
        message: 'LLM Buddy — Autonomous Research Agent API',
        endpoints: {
            health: 'GET /api/health',
            temperature: 'POST /api/temperature',
            hallucination: 'POST /api/hallucination',
            contextChat: 'POST /api/context-chat',
            promptSensitivity: 'POST /api/prompt-sensitivity',
            tokens: 'POST /api/tokens',
            agentChat: 'POST /api/agent/chat',
            agentTools: 'GET /api/agent/tools',
            researchChat: 'POST /api/research/chat',
            researchTools: 'GET /api/research/tools',
            ragIngest: 'POST /api/research/rag/ingest',
            ragDocs: 'GET /api/research/rag/docs',
        },
    });
});

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
    console.log(`[INFO] Server running on http://localhost:${PORT}`);
    console.log(`[INFO] CORS enabled for: ${process.env.FRONTEND_URL || 'http://localhost:5173'}`);
});

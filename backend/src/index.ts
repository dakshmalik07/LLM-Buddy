import express, { Application } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import llmRoutes from './routes/llmRoutes';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

dotenv.config();

const app: Application = express();
const PORT = process.env.PORT || 3001;

app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api', llmRoutes);

app.get('/', (_req, res) => {
    res.json({
        success: true,
        message: 'LLM Fundamentals Educational Platform API',
        endpoints: {
            health: 'GET /api/health',
            temperature: 'POST /api/temperature',
            hallucination: 'POST /api/hallucination',
            contextChat: 'POST /api/context-chat',
            promptSensitivity: 'POST /api/prompt-sensitivity',
            tokens: 'POST /api/tokens',
        },
    });
});

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
    console.log(`[INFO] Server running on http://localhost:${PORT}`);
    console.log(`[INFO] CORS enabled for: ${process.env.FRONTEND_URL || 'http://localhost:5173'}`);
});

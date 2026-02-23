import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const api = axios.create({
    baseURL: `${API_BASE_URL}/api`,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Temperature Playground
export const testTemperature = async (prompt: string, temperatures: number[]) => {
    const response = await api.post('/temperature', {
        prompt,
        compareTemperatures: temperatures,
    });
    return response.data;
};

// Hallucination Lab
export const testHallucination = async (
    query: string,
    useContext: boolean,
    context?: string
) => {
    const response = await api.post('/hallucination', {
        query,
        useContext,
        context,
    });
    return response.data;
};

// Context Chat
export const sendContextMessage = async (message: string, sessionId: string) => {
    const response = await api.post('/context-chat', {
        message,
        sessionId,
    });
    return response.data;
};

// Prompt Sensitivity
export const testPromptSensitivity = async (basePrompt: string, variations: string[]) => {
    const response = await api.post('/prompt-sensitivity', {
        basePrompt,
        variations,
    });
    return response.data;
};

// Token Visualization
export const analyzeTokens = async (text: string) => {
    const response = await api.post('/tokens', {
        text,
    });
    return response.data;
};

// Health Check
export const checkHealth = async () => {
    const response = await api.get('/health');
    return response.data;
};

// ── Agent APIs ────────────────────────────────────────────────

export const agentChat = async (message: string, sessionId: string) => {
    const response = await api.post('/agent/chat', { message, sessionId });
    return response.data;
};

export const getAgentTools = async () => {
    const response = await api.get('/agent/tools');
    return response.data;
};

export const clearAgentSession = async (sessionId: string) => {
    const response = await api.delete(`/agent/session/${sessionId}`);
    return response.data;
};

export default api;

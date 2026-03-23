import { Request, Response } from 'express';
import ollamaService from '../services/ollamaService';
import contextService from '../services/contextService';
import { TokenService } from '../services/tokenService';
import {
    TemperatureRequest,
    TemperatureResponse,
    HallucinationRequest,
    HallucinationResponse,
    ContextChatRequest,
    ContextChatResponse,
    PromptSensitivityRequest,
    PromptSensitivityResponse,
    TokenRequest,
    TokenResponse,
} from '../types';

export class LLMController {
    async temperaturePlayground(req: Request, res: Response): Promise<void> {
        const { prompt, temperature, compareTemperatures }: TemperatureRequest = req.body;

        if (!prompt) {
            res.status(400).json({ success: false, error: 'Prompt is required' });
            return;
        }

        try {
            const temperatures = compareTemperatures || [temperature];
            const results = await ollamaService.generateWithTemperatures(prompt, temperatures);

            const response: TemperatureResponse = {
                prompt,
                outputs: results.map(r => ({
                    temperature: r.temperature,
                    response: r.response,
                    tokenCount: TokenService.estimateTokens(r.response),
                })),
            };

            res.json({ success: true, data: response });
        } catch (error) {
            res.status(500).json({ success: false, error: 'Failed to generate responses' });
        }
    }

    async hallucinationLab(req: Request, res: Response): Promise<void> {
        const { query, useContext, context }: HallucinationRequest = req.body;

        if (!query) {
            res.status(400).json({ success: false, error: 'Query is required' });
            return;
        }

        try {
            const response = await ollamaService.testHallucination(query, useContext ? context : undefined);

            const result: HallucinationResponse = {
                query,
                response,
                usedContext: Boolean(useContext && context),
                context: useContext ? context : undefined,
                tokenCount: TokenService.estimateTokens(response),
            };

            res.json({ success: true, data: result });
        } catch (error) {
            res.status(500).json({ success: false, error: 'Failed to process query' });
        }
    }

    async contextChat(req: Request, res: Response): Promise<void> {
        const { message, sessionId }: ContextChatRequest = req.body;

        if (!message || !sessionId) {
            res.status(400).json({ success: false, error: 'Message and sessionId are required' });
            return;
        }

        try {
            contextService.addMessage(sessionId, 'user', message);
            const contextWindow = contextService.getContextWindow(sessionId);

            const messages = contextWindow.messages.map(msg => ({
                role: msg.role === 'user' ? 'user' as const : 'assistant' as const,
                content: msg.content,
            }));

            const assistantResponse = await ollamaService.chat(messages);
            const content = assistantResponse.content;
            contextService.addMessage(sessionId, 'assistant', content);

            const updatedContext = contextService.getContextWindow(sessionId);

            const response: ContextChatResponse = {
                response: content,
                conversationHistory: updatedContext.messages,
                contextSize: updatedContext.contextSize,
                maxContextSize: updatedContext.maxContextSize,
                contextUtilization: updatedContext.contextUtilization,
                tokenCount: TokenService.estimateTokens(content),
            };

            res.json({ success: true, data: response });
        } catch (error) {
            res.status(500).json({ success: false, error: 'Failed to process chat message' });
        }
    }

    async promptSensitivity(req: Request, res: Response): Promise<void> {
        const { basePrompt, variations }: PromptSensitivityRequest = req.body;

        if (!basePrompt || !variations || variations.length === 0) {
            res.status(400).json({ success: false, error: 'Base prompt and variations are required' });
            return;
        }

        try {
            const results = await ollamaService.testPromptVariations(variations);

            const response: PromptSensitivityResponse = {
                basePrompt,
                results: results.map(r => ({
                    prompt: r.prompt,
                    response: r.response,
                    tokenCount: TokenService.estimateTokens(r.response),
                })),
            };

            res.json({ success: true, data: response });
        } catch (error) {
            res.status(500).json({ success: false, error: 'Failed to test prompt variations' });
        }
    }

    async tokenVisualization(req: Request, res: Response): Promise<void> {
        const { text }: TokenRequest = req.body;

        if (!text) {
            res.status(400).json({ success: false, error: 'Text is required' });
            return;
        }

        try {
            const analysis = TokenService.analyzeTokens(text);
            const response: TokenResponse = { text, ...analysis };
            res.json({ success: true, data: response });
        } catch (error) {
            res.status(500).json({ success: false, error: 'Failed to analyze tokens' });
        }
    }

    async health(_req: Request, res: Response): Promise<void> {
        try {
            const ollamaHealthy = await ollamaService.healthCheck();

            res.json({
                success: true,
                data: {
                    status: ollamaHealthy ? 'healthy' : 'degraded',
                    ollama: ollamaHealthy,
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            res.status(503).json({ success: false, error: 'Service unhealthy' });
        }
    }
}

export default new LLMController();

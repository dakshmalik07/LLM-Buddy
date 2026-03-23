import { Ollama } from 'ollama';
import { ChatMessage, OllamaOptions, ToolDefinition } from '../types';

export interface OllamaChatResponse {
    content: string;
    tool_calls?: {
        function: {
            name: string;
            arguments: Record<string, any>;
        };
    }[];
}

export class OllamaService {
    private ollama: Ollama;
    private readonly defaultModel: string;

    constructor() {
        const host = process.env.OLLAMA_HOST || 'http://localhost:11434';
        this.defaultModel = process.env.MODEL_NAME || 'mistral';
        this.ollama = new Ollama({ host });
        console.log(`[INFO] Ollama initialized: ${host}, model: ${this.defaultModel}`);
    }

    // Core chat — now returns the full message so callers can inspect tool_calls
    async chat(
        messages: ChatMessage[],
        options: Partial<OllamaOptions> = {},
        tools?: ToolDefinition[],
    ): Promise<OllamaChatResponse> {
        const model = options.model || this.defaultModel;
        const temperature = options.temperature ?? 0.7;

        try {
            const requestPayload: Record<string, unknown> = {
                model,
                messages: messages as any[],
                options: { temperature },
                stream: false as const,
                ...(tools && tools.length > 0 ? { tools: tools as any[] } : {}),
            };
            if (options.format === 'json') {
                requestPayload.format = 'json';
            }

            const raw = await this.ollama.chat(requestPayload as any) as unknown as { message: { content?: string; tool_calls?: OllamaChatResponse['tool_calls'] } };

            return {
                content: raw.message.content ?? '',
                tool_calls: raw.message.tool_calls as OllamaChatResponse['tool_calls'],
            };
        } catch (error) {
            console.error('[ERROR] Ollama chat failed:', error);
            throw new Error('Failed to generate response from Ollama');
        }
    }

    // Convenience wrapper for callers that only need text (legacy compatibility)
    async chatText(messages: ChatMessage[], options: Partial<OllamaOptions> = {}): Promise<string> {
        const res = await this.chat(messages, options);
        return res.content;
    }

    async generateWithTemperatures(prompt: string, temperatures: number[]) {
        const results = await Promise.all(
            temperatures.map(async (temp) => {
                const res = await this.chat([{ role: 'user', content: prompt }], { temperature: temp });
                return { temperature: temp, response: res.content };
            })
        );
        return results;
    }

    async testHallucination(query: string, context?: string): Promise<string> {
        const messages: ChatMessage[] = [];

        if (context) {
            messages.push({
                role: 'system',
                content: `Use the following context to answer the question. If the answer is not in the context, say "I don't have enough information to answer that." Context: ${context}`,
            });
        }

        messages.push({ role: 'user', content: query });
        return this.chatText(messages, { temperature: 0.3 });
    }

    async testPromptVariations(prompts: string[], temperature: number = 0.7) {
        const results = await Promise.all(
            prompts.map(async (prompt) => {
                const res = await this.chat([{ role: 'user', content: prompt }], { temperature });
                return { prompt, response: res.content };
            })
        );
        return results;
    }

    async healthCheck(): Promise<boolean> {
        try {
            const models = await this.ollama.list();
            const hasModel = models.models.some(m => m.name.includes(this.defaultModel.split(':')[0]));

            if (!hasModel) {
                console.warn(`[WARN] Model ${this.defaultModel} not found`);
                return false;
            }
            return true;
        } catch (error) {
            console.error('[ERROR] Ollama health check failed:', error);
            return false;
        }
    }
}

export default new OllamaService();

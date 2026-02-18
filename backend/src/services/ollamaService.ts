import { Ollama } from 'ollama';
import { ChatMessage, OllamaOptions } from '../types';

export class OllamaService {
    private ollama: Ollama;
    private readonly defaultModel: string;

    constructor() {
        const host = process.env.OLLAMA_HOST || 'http://localhost:11434';
        this.defaultModel = process.env.MODEL_NAME || 'llama2';
        this.ollama = new Ollama({ host });
        console.log(`[INFO] Ollama initialized: ${host}, model: ${this.defaultModel}`);
    }

    async chat(messages: ChatMessage[], options: Partial<OllamaOptions> = {}): Promise<string> {
        const model = options.model || this.defaultModel;
        const temperature = options.temperature ?? 0.7;

        try {
            const response = await this.ollama.chat({
                model,
                messages,
                options: { temperature },
                stream: false,
            });
            return response.message.content;
        } catch (error) {
            console.error('[ERROR] Ollama chat failed:', error);
            throw new Error('Failed to generate response from Ollama');
        }
    }

    async generateWithTemperatures(prompt: string, temperatures: number[]) {
        const results = await Promise.all(
            temperatures.map(async (temp) => {
                const response = await this.chat([{ role: 'user', content: prompt }], { temperature: temp });
                return { temperature: temp, response };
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
        return this.chat(messages, { temperature: 0.3 });
    }

    async testPromptVariations(prompts: string[], temperature: number = 0.7) {
        const results = await Promise.all(
            prompts.map(async (prompt) => {
                const response = await this.chat([{ role: 'user', content: prompt }], { temperature });
                return { prompt, response };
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

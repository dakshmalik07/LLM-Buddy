import { Message, ConversationSession } from '../types';

export class ContextService {
    private sessions: Map<string, ConversationSession> = new Map();
    private readonly MAX_CONTEXT_TOKENS = 2048;

    getSession(sessionId: string): ConversationSession {
        if (!this.sessions.has(sessionId)) {
            this.sessions.set(sessionId, {
                sessionId,
                messages: [],
                createdAt: new Date(),
                lastActivity: new Date(),
            });
        }
        return this.sessions.get(sessionId)!;
    }

    addMessage(sessionId: string, role: 'user' | 'assistant', content: string): void {
        const session = this.getSession(sessionId);
        session.messages.push({
            role,
            content,
            timestamp: new Date().toISOString(),
        });
        session.lastActivity = new Date();
    }

    getContextWindow(sessionId: string) {
        const session = this.getSession(sessionId);
        const allMessages = session.messages;

        let currentTokens = 0;
        const includedMessages: Message[] = [];

        // Include messages from most recent backwards until we hit limit
        for (let i = allMessages.length - 1; i >= 0; i--) {
            const estimatedTokens = this.estimateMessageTokens(allMessages[i]);

            if (currentTokens + estimatedTokens > this.MAX_CONTEXT_TOKENS) {
                break;
            }

            includedMessages.unshift(allMessages[i]);
            currentTokens += estimatedTokens;
        }

        return {
            messages: includedMessages,
            contextSize: currentTokens,
            maxContextSize: this.MAX_CONTEXT_TOKENS,
            contextUtilization: (currentTokens / this.MAX_CONTEXT_TOKENS) * 100,
        };
    }

    private estimateMessageTokens(message: Message): number {
        const roleTokens = 4;
        const contentTokens = Math.ceil(message.content.length / 4);
        return roleTokens + contentTokens;
    }
}

export default new ContextService();

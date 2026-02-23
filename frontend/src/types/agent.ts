// Frontend types for agent responses

export interface AgentTraceStep {
    type: 'thinking' | 'toolCall' | 'toolResult' | 'answer';
    content?: string;
    toolName?: string;
    args?: Record<string, any>;
    result?: any;
    error?: string;
}

export interface AgentMessage {
    role: 'user' | 'assistant';
    content: string;
    timestamp: string;
}

export interface ToolSchema {
    name: string;
    description: string;
    parameters: Record<string, any>;
}

export interface AgentChatResponse {
    steps: AgentTraceStep[];
    finalAnswer: string;
    conversationHistory: AgentMessage[];
    contextSize: number;
    maxContextSize: number;
    contextUtilization: number;
    totalTokens: number;
}

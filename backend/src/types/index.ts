// Request/Response Types

export interface TemperatureRequest {
    prompt: string;
    temperature: number;
    compareTemperatures?: number[];
}

export interface TemperatureResponse {
    prompt: string;
    outputs: {
        temperature: number;
        response: string;
        tokenCount: number;
    }[];
}

export interface HallucinationRequest {
    query: string;
    useContext?: boolean;
    context?: string;
}

export interface HallucinationResponse {
    query: string;
    response: string;
    usedContext: boolean;
    context?: string;
    tokenCount: number;
}

export interface ContextChatRequest {
    message: string;
    sessionId: string;
}

export interface ContextChatResponse {
    response: string;
    conversationHistory: Message[];
    contextSize: number;
    maxContextSize: number;
    contextUtilization: number;
    tokenCount: number;
}

export interface Message {
    role: 'user' | 'assistant';
    content: string;
    timestamp: string;
}

export interface PromptSensitivityRequest {
    basePrompt: string;
    variations: string[];
}

export interface PromptSensitivityResponse {
    basePrompt: string;
    results: {
        prompt: string;
        response: string;
        tokenCount: number;
    }[];
}

export interface TokenRequest {
    text: string;
}

export interface TokenResponse {
    text: string;
    estimatedTokens: number;
    characterCount: number;
    wordCount: number;
    costEstimate: {
        inputCost: number;
        outputCostPer1k: number;
        currency: string;
    };
}

// Service Types

export interface OllamaOptions {
    model: string;
    temperature?: number;
    stream?: boolean;
    format?: 'json';
}

// Native tool calling types — mirrors the Ollama SDK's format
export interface ToolFunction {
    name: string;
    description: string;
    parameters: Record<string, any>;
}

export interface ToolDefinition {
    type: 'function';
    function: ToolFunction;
}

export interface ToolCall {
    function: {
        name: string;
        arguments: Record<string, any>;
    };
}

export interface ChatMessage {
    role: 'system' | 'user' | 'assistant' | 'tool';
    content: string;
    tool_calls?: ToolCall[];    // present on assistant messages that want a tool
    tool_call_id?: string;     // present on tool-result messages
}

export interface ConversationSession {
    sessionId: string;
    messages: Message[];
    createdAt: Date;
    lastActivity: Date;
}

// ── Agent Types ──────────────────────────────────────────────

export interface AgentMessage {
    role: 'user' | 'assistant';
    content: string;
    timestamp: string;
}

export interface AgentSession {
    sessionId: string;
    messages: AgentMessage[];
    createdAt: Date;
    lastActivity: Date;
}

export type AgentTraceStep =
    | { type: 'thinking'; content: string }
    | { type: 'toolCall'; toolName: string; args: Record<string, any> }
    | { type: 'toolResult'; toolName: string; result: any; error?: string }
    | { type: 'answer'; content: string };

export interface AgentChatRequest {
    message: string;
    sessionId: string;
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

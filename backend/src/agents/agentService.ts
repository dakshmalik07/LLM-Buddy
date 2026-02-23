import ollamaService from '../services/ollamaService';
import { routeTool } from './toolRouter';
import { buildToolPrompt, TOOL_DEFINITIONS } from '../schemas/toolSchemas';
import { AgentMessage, AgentSession, AgentTraceStep, ChatMessage } from '../types';

// In-memory session store (ready for Redis later)
const sessions = new Map<string, AgentSession>();

const MAX_ITERATIONS = 5; // prevent infinite loops
const MAX_CONTEXT_TOKENS = 3000;

// --------------- Session Management ---------------

export function getSession(sessionId: string): AgentSession {
    if (!sessions.has(sessionId)) {
        sessions.set(sessionId, {
            sessionId,
            messages: [],
            createdAt: new Date(),
            lastActivity: new Date(),
        });
    }
    return sessions.get(sessionId)!;
}

export function clearSession(sessionId: string): void {
    sessions.delete(sessionId);
}

function estimateTokens(text: string): number {
    return Math.ceil(text.length / 4);
}

function getContextMessages(session: AgentSession): AgentMessage[] {
    const all = session.messages;
    let tokens = 0;
    const result: AgentMessage[] = [];

    for (let i = all.length - 1; i >= 0; i--) {
        const t = estimateTokens(all[i].content);
        if (tokens + t > MAX_CONTEXT_TOKENS) break;
        result.unshift(all[i]);
        tokens += t;
    }
    return result;
}

function getContextUtilization(session: AgentSession): number {
    const tokens = getContextMessages(session)
        .reduce((sum, m) => sum + estimateTokens(m.content), 0);
    return Math.min(100, Math.round((tokens / MAX_CONTEXT_TOKENS) * 100));
}

// --------------- Main Agent Loop (Native Function Calling) ---------------

export interface AgentRunResult {
    steps: AgentTraceStep[];
    finalAnswer: string;
    conversationHistory: AgentMessage[];
    contextSize: number;
    maxContextSize: number;
    contextUtilization: number;
    totalTokens: number;
}

export async function runAgent(sessionId: string, userMessage: string): Promise<AgentRunResult> {
    const session = getSession(sessionId);

    // Add user message to history
    session.messages.push({ role: 'user', content: userMessage, timestamp: new Date().toISOString() });
    session.lastActivity = new Date();

    const steps: AgentTraceStep[] = [];
    let finalAnswer = '';
    let totalTokens = 0;

    // Build the conversation for Ollama
    const systemPrompt = buildToolPrompt();
    const contextMessages = getContextMessages(session);

    // ollamaMessages is the full conversation including tool result turns
    const ollamaMessages: ChatMessage[] = [
        { role: 'system', content: systemPrompt },
        ...contextMessages.slice(0, -1).map(m => ({
            role: m.role as 'user' | 'assistant',
            content: m.content,
        })),
        { role: 'user', content: userMessage },
    ];

    let iteration = 0;

    while (iteration < MAX_ITERATIONS) {
        iteration++;

        // Step 1: Call the LLM, passing the tools for native function calling
        const llmResponse = await ollamaService.chat(ollamaMessages, { temperature: 0.3 }, TOOL_DEFINITIONS);
        totalTokens += estimateTokens(llmResponse.content);

        // Step 2: Record the LLM's "thinking" (content — may be empty when tool_calls are present)
        if (llmResponse.content) {
            steps.push({ type: 'thinking', content: llmResponse.content });
        }

        // Step 3: Check if the model wants to call a tool (native format)
        const toolCalls = llmResponse.tool_calls;
        if (!toolCalls || toolCalls.length === 0) {
            // No tool call — this is the final answer
            finalAnswer = llmResponse.content.trim() || 'I was unable to generate a response. Please try again.';
            steps.push({ type: 'answer', content: finalAnswer });
            break;
        }

        // Step 4: Process the first tool call (agents typically call one at a time)
        const toolCall = toolCalls[0];
        const toolName = toolCall.function.name;
        const toolArgs = toolCall.function.arguments;

        steps.push({
            type: 'toolCall',
            toolName,
            args: toolArgs,
        });

        // Step 5: Execute the tool
        const toolResult = await routeTool(toolName, toolArgs);
        totalTokens += estimateTokens(JSON.stringify(toolResult.result ?? toolResult.error));

        steps.push({
            type: 'toolResult',
            toolName,
            result: toolResult.error ? { error: toolResult.error } : toolResult.result,
            error: toolResult.error,
        });

        // Step 6: Append the assistant's tool_call turn and the tool result turn
        // so the model can use the result to formulate its final answer.
        const toolResultContent = toolResult.error
            ? `Error: ${toolResult.error}`
            : JSON.stringify(toolResult.result, null, 2);

        ollamaMessages.push({
            role: 'assistant',
            content: llmResponse.content ?? '',
            tool_calls: toolCalls,
        });

        // Native tool calling requires the tool_call_id to match the tool request
        ollamaMessages.push({
            role: 'tool',
            content: toolResultContent,
            tool_call_id: (toolCall as any).id,
        });
    }

    if (!finalAnswer) {
        finalAnswer = 'I reached the maximum number of steps. Please try a simpler query.';
        steps.push({ type: 'answer', content: finalAnswer });
    }

    // Save assistant response to session history
    session.messages.push({ role: 'assistant', content: finalAnswer, timestamp: new Date().toISOString() });

    return {
        steps,
        finalAnswer,
        conversationHistory: getContextMessages(session),
        contextSize: getContextMessages(session).reduce((s, m) => s + estimateTokens(m.content), 0),
        maxContextSize: MAX_CONTEXT_TOKENS,
        contextUtilization: getContextUtilization(session),
        totalTokens,
    };
}

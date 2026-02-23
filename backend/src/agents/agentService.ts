import ollamaService from '../services/ollamaService';
import { routeTool } from './toolRouter';
import { buildToolPrompt } from '../schemas/toolSchemas';
import { AgentMessage, AgentSession, AgentTraceStep } from '../types';

// In-memory session store (ready for Redis later)
const sessions = new Map<string, AgentSession>();

const TOOL_CALL_REGEX = /TOOL_CALL:\s*(\{[\s\S]*?\})/;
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

// --------------- Parse LLM response ---------------

function parseToolCall(text: string): { toolName: string; args: Record<string, any> } | null {
    const match = text.match(TOOL_CALL_REGEX);
    if (!match) return null;

    try {
        const parsed = JSON.parse(match[1]);
        if (parsed.tool && parsed.args) {
            return { toolName: parsed.tool, args: parsed.args };
        }
    } catch {
        // not a valid tool call
    }
    return null;
}

// --------------- Main Agent Loop ---------------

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

    // Build initial messages for Ollama
    const systemPrompt = buildToolPrompt();
    const contextMessages = getContextMessages(session);

    const ollamaMessages = [
        { role: 'system' as const, content: systemPrompt },
        ...contextMessages.slice(0, -1).map(m => ({  // history (excluding latest user msg)
            role: m.role as 'user' | 'assistant',
            content: m.content,
        })),
        { role: 'user' as const, content: userMessage },
    ];

    let iteration = 0;

    while (iteration < MAX_ITERATIONS) {
        iteration++;

        // Step 1: Call LLM
        const llmRaw = await ollamaService.chat(ollamaMessages, { temperature: 0.3 });
        totalTokens += estimateTokens(llmRaw);

        steps.push({ type: 'thinking', content: llmRaw });

        // Step 2: Check if it wants to call a tool
        const toolCall = parseToolCall(llmRaw);

        if (!toolCall) {
            // No tool call — this is the final answer.
            // Safety guard: if the LLM still outputs a raw TOOL_CALL string here,
            // it means it got confused. Replace it with a fallback rather than
            // showing the user a raw JSON tool call as an answer.
            const raw = llmRaw.trim();
            if (raw.startsWith('TOOL_CALL:')) {
                finalAnswer = 'I was unable to process the tool result. Please try again.';
            } else {
                finalAnswer = raw;
            }
            steps.push({ type: 'answer', content: finalAnswer });
            break;
        }

        // Step 3: Record the tool call
        steps.push({
            type: 'toolCall',
            toolName: toolCall.toolName,
            args: toolCall.args,
        });

        // Step 4: Execute the tool
        const toolResult = await routeTool(toolCall.toolName, toolCall.args);
        totalTokens += estimateTokens(JSON.stringify(toolResult.result));

        steps.push({
            type: 'toolResult',
            toolName: toolCall.toolName,
            result: toolResult.error ? { error: toolResult.error } : toolResult.result,
            error: toolResult.error,
        });

        // Step 5: Feed tool result back into conversation.
        // The prefix "TOOL RESULT — Now answer in plain English:" is a strong
        // nudge for small local LLMs to switch into answer mode and NOT output
        // another TOOL_CALL line.
        const toolResultBody = toolResult.error
            ? `Error from tool: ${toolResult.error}`
            : JSON.stringify(toolResult.result, null, 2);

        const toolResultMsg = `TOOL RESULT — Now answer in plain English (no TOOL_CALL):
${toolResultBody}`;

        ollamaMessages.push({ role: 'assistant', content: llmRaw });
        ollamaMessages.push({ role: 'user', content: toolResultMsg });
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

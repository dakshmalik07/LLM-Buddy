/**
 * ═══════════════════════════════════════════════════════════════════
 *  RESEARCH AGENT — Plan → Execute → Reflect
 * ═══════════════════════════════════════════════════════════════════
 *
 *  This is the MAIN ORCHESTRATOR of the agentic AI system.
 *  It implements a 3-phase reasoning loop:
 *
 *  ┌────────────────────────────────────────────────────────────┐
 *  │  PHASE 1: PLAN                                             │
 *  │  LLM receives the user query + list of available tools     │
 *  │  LLM outputs a JSON array of sub-tasks:                    │
 *  │  [{ task, tool, args }, { task, tool, args }, ...]          │
 *  │  Each sub-task identifies WHICH tool to call and WITH WHAT  │
 *  └───────────────────────────┬────────────────────────────────┘
 *                              │
 *  ┌───────────────────────────▼────────────────────────────────┐
 *  │  PHASE 2: EXECUTE                                          │
 *  │  All planned tool calls run IN PARALLEL via                 │
 *  │  Promise.allSettled (parallelExecutor.ts)                   │
 *  │  Results are collected with timing info                     │
 *  └───────────────────────────┬────────────────────────────────┘
 *                              │
 *  ┌───────────────────────────▼────────────────────────────────┐
 *  │  PHASE 3: SYNTHESIZE + REFLECT                             │
 *  │  LLM sees all tool results → writes a comprehensive answer │
 *  │  Then LLM scores its own answer (1-10)                     │
 *  │  If score < 7 → loops back to PLAN with feedback           │
 *  │  If score >= 7 → returns final answer                      │
 *  └────────────────────────────────────────────────────────────┘
 *
 *  WHY THIS PATTERN?
 *  - Planning lets the LLM decompose complex queries
 *  - Parallel execution is fast (all tools run simultaneously)
 *  - Reflection catches incomplete or wrong answers and retries
 *  - This is the same pattern used by research agents like
 *    AutoGPT, BabyAGI, and OpenAI's internal agent systems
 * ═══════════════════════════════════════════════════════════════════
 */

import ollamaService from '../services/ollamaService';
import toolRegistry from './toolRegistry';
import { executeToolsInParallel, ParallelToolResult } from './parallelExecutor';
import { ChatMessage } from '../types';

// ─── Constants ────────────────────────────────────────────────────
const MAX_REFLECT_RETRIES = 2;     // max times to re-plan after low score
const REFLECT_THRESHOLD = 7;       // minimum acceptable score (out of 10)

// ─── Types ────────────────────────────────────────────────────────

/** A single step in the plan created by the LLM */
export interface PlanStep {
    id: number;
    task: string;         // human-readable description of the sub-task
    tool: string;         // which tool to call (must match registry name)
    args: Record<string, any>;  // arguments to pass to the tool
}

/** Result of the reflection phase */
export interface ReflectionResult {
    score: number;         // 1-10 rating
    reasoning: string;     // why the LLM gave this score
    isComplete: boolean;   // true if score >= threshold
    suggestions?: string;  // what to improve (if score is low)
}

/** Each step in the execution trace (sent to frontend for visualization) */
export type ResearchTraceStep =
    | { type: 'planning'; content: string; plan: PlanStep[] }
    | { type: 'executing'; toolName: string; args: Record<string, any> }
    | { type: 'toolResult'; toolName: string; result: any; error?: string; durationMs: number }
    | { type: 'synthesizing'; content: string }
    | { type: 'reflecting'; reflection: ReflectionResult }
    | { type: 'replanning'; reason: string }
    | { type: 'answer'; content: string };

/** The complete response from the research agent */
export interface ResearchAgentResponse {
    steps: ResearchTraceStep[];
    finalAnswer: string;
    plan: PlanStep[];
    reflection: ReflectionResult;
    toolResults: ParallelToolResult[];
    totalDurationMs: number;
    retryCount: number;
}

// ─── Session Management ───────────────────────────────────────────
interface ResearchSession {
    messages: { role: 'user' | 'assistant'; content: string; timestamp: string }[];
    lastActivity: Date;
}

const sessions = new Map<string, ResearchSession>();

function getSession(sessionId: string): ResearchSession {
    if (!sessions.has(sessionId)) {
        sessions.set(sessionId, { messages: [], lastActivity: new Date() });
    }
    return sessions.get(sessionId)!;
}

export function clearResearchSession(sessionId: string) {
    sessions.delete(sessionId);
}

// ─── PHASE 1: PLAN ───────────────────────────────────────────────

/**
 * createPlan() — Ask the LLM to break a query into sub-tasks.
 *
 * The LLM receives:
 *   - The user's question
 *   - A list of available tools (name + description + parameters)
 *   - Instructions to output a JSON array of sub-tasks
 *
 * If no tools are needed (simple question), the LLM returns an empty plan
 * and we skip the execute phase.
 *
 * @param previousFeedback - If this is a re-plan after reflection,
 *                           includes the reflector's suggestions
 */
async function createPlan(
    query: string,
    previousFeedback?: string
): Promise<{ plan: PlanStep[]; rawThinking: string }> {
    // Build a description of all enabled tools for the LLM
    const enabledTools = toolRegistry.getEnabledTools();
    const toolDescriptions = enabledTools.map(t =>
        `- ${t.name}: ${t.description}\n  Parameters: ${JSON.stringify(t.parameters)}`
    ).join('\n');

    const systemPrompt = `You are a research planning agent. Your job is to break down a user's question into sub-tasks, each using one of the available tools.

AVAILABLE TOOLS:
${toolDescriptions}

CRITICAL — RAG (rag_search): Use the rag_search tool whenever the user asks about personal notes, uploaded documents, or internal knowledge. If the user asks "what do my notes say about X?" or "what's in my documents?" you MUST include a rag_search step with an appropriate query.

INSTRUCTIONS:
1. First think (in "thought") which tools are needed and why — this Chain of Thought helps you decide to use tools before answering.
2. Then output your "plan" as a JSON array of sub-tasks.
3. Output a JSON object with "thought" and "plan" (see format below).

OUTPUT FORMAT (strict JSON object only — no markdown, no code fences, no preamble like "Sure, here is your JSON"):
{
  "thought": "Reasoning here: what the user needs, which tools to use and why",
  "plan": [
    { "id": 1, "task": "description of what this step does", "tool": "tool_name", "args": { ... } },
    { "id": 2, "task": "description", "tool": "tool_name", "args": { ... } }
  ]
}

RULES:
- Use ONLY the tools listed above.
- If the user asks about personal notes, uploaded documents, or internal knowledge, you MUST use the rag_search tool.
- You MUST use tools for any factual query involving weather, sports, scores, search, or external knowledge.
- When using the football tool, choose the correct league_id:
  - 39 = Premier League (England)
  - 140 = La Liga (Spain)
  - 61 = Ligue 1 (France)
  - 135 = Serie A (Italy)
  - 78 = Bundesliga (Germany)
- If the user asks "Ligue 1", you MUST use league_id=61 (France). Do NOT confuse it with La Liga (140) or Bundesliga (78).
- If the question can be answered without any tools (simple greeting or meta-question), return an empty plan array: "plan": []
- All tools in the plan will run in PARALLEL.
- Fill in the exact parameters each tool needs.
${previousFeedback ? `\nPREVIOUS ATTEMPT FEEDBACK:\n${previousFeedback}\nPlease fix the plan based on this feedback.` : ''}`;

    const messages: ChatMessage[] = [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: query },
    ];

    const response = await ollamaService.chatText(messages, { temperature: 0.1, format: 'json' });

    // Parse the JSON plan from the LLM's response
    let plan: PlanStep[] = [];
    let thought = '';
    try {
        const cleaned = response.replace(/^[^{[]*/, '').replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
        const parsed = JSON.parse(cleaned);

        if (typeof parsed === 'object' && parsed !== null) {
            thought = parsed.thought || '';
            plan = Array.isArray(parsed.plan) ? parsed.plan : (Array.isArray(parsed) ? parsed : []);
        } else if (Array.isArray(parsed)) {
            plan = parsed;
        }

        plan = plan.filter((step: any) =>
            step && typeof step.tool === 'string' && typeof step.task === 'string'
        );

        // Heuristic guardrail: fix common league_id mixups for league_winner queries
        // (local models often ignore the mapping in the prompt).
        const q = query.toLowerCase();
        const wantsLeague = {
            premierLeague: q.includes('premier league'),
            laLiga: q.includes('la liga'),
            ligue1: q.includes('ligue 1') || q.includes('ligue1'),
            serieA: q.includes('serie a') || q.includes('seriea'),
            bundesliga: q.includes('bundesliga'),
        };
        const leagueIdByName: Record<keyof typeof wantsLeague, number> = {
            premierLeague: 39,
            laLiga: 140,
            ligue1: 61,
            serieA: 135,
            bundesliga: 78,
        };
        const forcedLeagueId =
            (wantsLeague.ligue1 && leagueIdByName.ligue1) ||
            (wantsLeague.laLiga && leagueIdByName.laLiga) ||
            (wantsLeague.premierLeague && leagueIdByName.premierLeague) ||
            (wantsLeague.serieA && leagueIdByName.serieA) ||
            (wantsLeague.bundesliga && leagueIdByName.bundesliga) ||
            null;

        if (forcedLeagueId) {
            for (const step of plan as any[]) {
                const tool = String(step.tool || '').toLowerCase().trim();
                const qt = String(step.args?.query_type || '').toLowerCase().trim();
                if (tool === 'football' && qt === 'league_winner') {
                    step.args = { ...(step.args || {}), league_id: forcedLeagueId };
                }
            }
        }

        // Heuristic guardrail: for Premier League winner questions in the range
        // covered by our RAG table (1999–2010), always include a rag_search step
        // so the answer comes from notes instead of model memory or a flaky API.
        const premierMatch = q.match(/premier league/);
        const yearMatch = q.match(/(19|20)\d{2}/);
        if (premierMatch && yearMatch) {
            const year = parseInt(yearMatch[0], 10);
            if (year >= 1999 && year <= 2010) {
                const alreadyHasRag = (plan as any[]).some(
                    step => String(step.tool || '').toLowerCase().trim() === 'rag_search'
                );
                if (!alreadyHasRag) {
                    const ragStep: PlanStep = {
                        id: 0,
                        task: 'Search notes for Premier League winners in the specified season',
                        tool: 'rag_search',
                        args: { query, top_k: 3 },
                    };
                    plan = [ragStep, ...plan];
                }
            }
        }
    } catch {
        console.warn('[ResearchAgent] Failed to parse plan JSON:', response);
        plan = [];
    }

    return { plan, rawThinking: thought || response };
}

// ─── PHASE 2: EXECUTE ────────────────────────────────────────────

/**
 * executePlan() — Run all planned tool calls in parallel.
 *
 * Converts the plan's steps into parallel tool calls and fires
 * them all at once. Returns structured results with timing.
 */
async function executePlan(plan: PlanStep[]): Promise<ParallelToolResult[]> {
    if (plan.length === 0) return [];

    const toolCalls = plan.map(step => ({
        toolName: (step.tool || '').toLowerCase().trim(),
        args: step.args || {},
    }));

    const result = await executeToolsInParallel(toolCalls);
    return result.results;
}

// ─── PHASE 3A: SYNTHESIZE ────────────────────────────────────────

/**
 * synthesizeAnswer() — Combine all tool results into a final answer.
 *
 * The LLM receives the original question + all tool results and
 * writes a comprehensive, natural-language answer.
 */
async function synthesizeAnswer(
    query: string,
    plan: PlanStep[],
    toolResults: ParallelToolResult[],
    conversationContext: string
): Promise<string> {
    // If ALL tools failed or returned no data, short-circuit with a safe response
    // instead of asking the model (which might hallucinate the answer).
    const hasAnySuccessfulData = toolResults.some(r => !r.error && r.result !== null && r.result !== undefined);
    if (toolResults.length > 0 && !hasAnySuccessfulData) {
        const toolStatusSummary = toolResults
            .map(r => `${r.toolName}: ${r.error || 'no data'}`)
            .join('; ');
        return `I could not find information on "${query}" because all tools failed or returned no data. Tool statuses: ${toolStatusSummary}. Please check tool configuration (API keys, connectivity) or provide the information in your notes so I can search it with rag_search.`;
    }

    // Format tool results for the LLM to read
    const resultsText = toolResults.map((r, i) => {
        const planStep = plan[i];
        const status = r.error ? `❌ ERROR: ${r.error}` : JSON.stringify(r.result, null, 2);
        return `[Tool: ${r.toolName}] Task: ${planStep?.task || 'N/A'}\nResult: ${status}`;
    }).join('\n\n');

    const systemPrompt = `You are a research assistant. The user asked a question and several tools were called to gather information. Synthesize all the tool results into a comprehensive, well-structured answer.

TOOL RESULTS:
${resultsText}

INSTRUCTIONS:
- Write a clear, natural-language answer
- Include specific data from the tool results (numbers, names, etc.)
- If a tool failed, acknowledge it and work with the data you have
- NEVER make up facts, dates, or names. Only use information that appears in the tool results.
- If tools return no results or the results do not contain the answer, state clearly: "I could not find information on [topic]." Do not guess or invent information.
- Be thorough but concise
${conversationContext ? `\nCONVERSATION CONTEXT:\n${conversationContext}` : ''}`;

    const messages: ChatMessage[] = [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: query },
    ];

    console.log('[ResearchAgent] Synthesizing answer...');
    const result = await ollamaService.chatText(messages, { temperature: 0.3 });
    console.log('[ResearchAgent] Synthesis complete.');
    return result;
}

// ─── PHASE 3B: REFLECT ──────────────────────────────────────────

/**
 * reflectOnAnswer() — Self-critique the synthesized answer.
 *
 * The LLM evaluates its own answer on a 1-10 scale:
 *   - Is the answer complete?
 *   - Does it address all parts of the question?
 *   - Is it accurate based on the tool data?
 *
 * If score < 7, the agent replans with the reflector's suggestions.
 * This is what makes the agent "self-improving".
 */
async function reflectOnAnswer(
    query: string,
    answer: string,
    plan: PlanStep[]
): Promise<ReflectionResult> {
    const planSummary = plan.length > 0 ? plan.map(s => `- ${s.task} (tool: ${s.tool})`).join('\n') : '(no tools were used — direct answer)';

    const systemPrompt = `You are a quality reviewer. Evaluate the following answer to the user's question.

USER QUESTION: ${query}

PLAN THAT WAS EXECUTED:
${planSummary}

ANSWER TO EVALUATE:
${answer}

FACTUAL VERIFICATION: If the user asked for facts (scores, weather, information from documents/notes), but no tools were used (plan was empty), you MUST give a score below 7 and suggest re-planning with the appropriate tool.

Score the answer from 1 to 10 and explain your reasoning.

OUTPUT FORMAT (strict JSON only — no markdown, no code fences, no preamble):
{
  "score": <number 1-10>,
  "reasoning": "why you gave this score",
  "suggestions": "what could be improved (or empty string if score >= 7)"
}`;

    const messages: ChatMessage[] = [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: 'Please evaluate the answer above.' },
    ];

    console.log('[ResearchAgent] Reflecting on answer...');
    const response = await ollamaService.chatText(messages, { temperature: 0.1, format: 'json' });
    console.log('[ResearchAgent] Reflection complete.');

    try {
        const cleaned = response.replace(/^[^{]*/, '').replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
        const parsed = JSON.parse(cleaned);

        let score = Math.min(10, Math.max(1, parsed.score ?? 5));
        const toolIndicators = ['weather', 'who won', 'score', 'search', 'find', 'date', 'notes', 'documents', 'my notes', 'uploaded', 'what do my', 'internal knowledge'];
        const needsTools = toolIndicators.some(word => query.toLowerCase().includes(word));
        const toolBypass = needsTools && plan.length === 0;

        if (toolBypass) {
            score = Math.min(score, 6);
        }

        const defaultSuggestion = toolBypass
            ? 'You attempted to answer without using tools. Re-plan and use the appropriate tool.'
            : '';

        return {
            score,
            reasoning: parsed.reasoning || 'No reasoning provided',
            isComplete: score >= REFLECT_THRESHOLD,
            suggestions: parsed.suggestions ?? defaultSuggestion,
        };
    } catch {
        // If we can't parse, assume the answer is okay
        return {
            score: 7,
            reasoning: 'Could not parse reflection response — assuming acceptable quality',
            isComplete: true,
        };
    }
}

// ─── MAIN ORCHESTRATOR ───────────────────────────────────────────

/**
 * runResearchAgent() — The main entry point.
 *
 * This function ties all three phases together in a loop:
 *
 *   1. PLAN → break query into sub-tasks
 *   2. EXECUTE → run all tools in parallel
 *   3. SYNTHESIZE → combine results into an answer
 *   4. REFLECT → score the answer
 *   5. If score < 7 and retries left → go back to step 1
 *   6. Otherwise → return the final answer
 *
 * Every phase emits trace steps so the frontend can visualize
 * the entire reasoning process in real-time.
 */
export async function runResearchAgent(
    sessionId: string,
    userMessage: string
): Promise<ResearchAgentResponse> {
    const overallStart = Date.now();
    const session = getSession(sessionId);

    // Add user message to history
    session.messages.push({ role: 'user', content: userMessage, timestamp: new Date().toISOString() });
    session.lastActivity = new Date();

    const steps: ResearchTraceStep[] = [];
    let finalAnswer = '';
    let finalPlan: PlanStep[] = [];
    let finalReflection: ReflectionResult = { score: 0, reasoning: '', isComplete: false };
    let finalToolResults: ParallelToolResult[] = [];
    let retryCount = 0;
    let previousFeedback: string | undefined;

    // Build conversation context from previous messages
    const contextMessages = session.messages.slice(-6); // last 3 exchanges
    const conversationContext = contextMessages
        .map(m => `${m.role}: ${m.content}`)
        .join('\n');

    // ─── The Plan → Execute → Reflect Loop ────────────────────
    for (let attempt = 0; attempt <= MAX_REFLECT_RETRIES; attempt++) {
        console.log(`[ResearchAgent] Attempt ${attempt + 1}/${MAX_REFLECT_RETRIES + 1}`);

        // ── PHASE 1: PLAN ──────────────────────────────────────
        const { plan, rawThinking } = await createPlan(userMessage, previousFeedback);
        finalPlan = plan;

        steps.push({
            type: 'planning',
            content: rawThinking,
            plan,
        });

        console.log(`[ResearchAgent] Plan: ${plan.length} steps`);

        // If no tools needed, answer directly
        if (plan.length === 0) {
            const directAnswer = await ollamaService.chatText([
                { role: 'system', content: 'You are a helpful assistant. Answer the user\'s question directly and thoroughly.' },
                { role: 'user', content: userMessage },
            ], { temperature: 0.3 });

            finalAnswer = directAnswer;
            finalReflection = { score: 8, reasoning: 'Direct answer, no tools required.', isComplete: true };
            steps.push({ type: 'answer', content: directAnswer });
            break;
        }

        // ── PHASE 2: EXECUTE ───────────────────────────────────
        // Emit "executing" steps for the UI animation (normalized name = what we actually call)
        const normalizedToolName = (t: string) => (t || '').toLowerCase().trim();
        for (const step of plan) {
            steps.push({ type: 'executing', toolName: normalizedToolName(step.tool), args: step.args || {} });
        }

        const toolResults = await executePlan(plan);
        finalToolResults = toolResults;

        // Emit results for each tool
        for (const result of toolResults) {
            steps.push({
                type: 'toolResult',
                toolName: result.toolName,
                result: result.result,
                error: result.error,
                durationMs: result.durationMs,
            });
        }

        // ── PHASE 3A: SYNTHESIZE ───────────────────────────────
        const answer = await synthesizeAnswer(userMessage, plan, toolResults, conversationContext);
        steps.push({ type: 'synthesizing', content: answer });

        // ── PHASE 3B: REFLECT ──────────────────────────────────
        const reflection = await reflectOnAnswer(userMessage, answer, plan);
        finalReflection = reflection;
        steps.push({ type: 'reflecting', reflection });

        console.log(`[ResearchAgent] Reflection score: ${reflection.score}/10`);

        if (reflection.isComplete) {
            // Score is acceptable — we're done!
            finalAnswer = answer;
            steps.push({ type: 'answer', content: answer });
            break;
        }

        // Score is too low — replan with feedback
        if (attempt < MAX_REFLECT_RETRIES) {
            retryCount++;
            previousFeedback = `Score: ${reflection.score}/10. Issues: ${reflection.suggestions}`;
            steps.push({ type: 'replanning', reason: previousFeedback });
            console.log(`[ResearchAgent] Replanning: ${previousFeedback}`);
        } else {
            // Max retries reached — return the best answer we have
            finalAnswer = answer;
            steps.push({ type: 'answer', content: answer });
        }
    }

    // Save assistant response to session
    session.messages.push({ role: 'assistant', content: finalAnswer, timestamp: new Date().toISOString() });

    return {
        steps,
        finalAnswer,
        plan: finalPlan,
        reflection: finalReflection,
        toolResults: finalToolResults,
        totalDurationMs: Date.now() - overallStart,
        retryCount,
    };
}

/**
 * Types for the Research Agent feature.
 * These mirror the backend response shapes from researchAgent.ts.
 */

// ─── Plan Step ────────────────────────────────────────────────────
export interface PlanStep {
    id: number;
    task: string;
    tool: string;
    args: Record<string, any>;
}

// ─── Reflection ───────────────────────────────────────────────────
export interface ReflectionResult {
    score: number;
    reasoning: string;
    isComplete: boolean;
    suggestions?: string;
}

// ─── Tool Result (from parallel execution) ────────────────────────
export interface ParallelToolResult {
    toolName: string;
    args: Record<string, any>;
    result: any;
    error?: string;
    durationMs: number;
}

// ─── Trace Steps (each phase of the agent emits these) ────────────
export type ResearchTraceStep =
    | { type: 'planning'; content: string; plan: PlanStep[] }
    | { type: 'executing'; toolName: string; args: Record<string, any> }
    | { type: 'toolResult'; toolName: string; result: any; error?: string; durationMs: number }
    | { type: 'synthesizing'; content: string }
    | { type: 'reflecting'; reflection: ReflectionResult }
    | { type: 'replanning'; reason: string }
    | { type: 'answer'; content: string };

// ─── Full Response ────────────────────────────────────────────────
export interface ResearchAgentResponse {
    steps: ResearchTraceStep[];
    finalAnswer: string;
    plan: PlanStep[];
    reflection: ReflectionResult;
    toolResults: ParallelToolResult[];
    totalDurationMs: number;
    retryCount: number;
}

// ─── Tool Info (from registry) ────────────────────────────────────
export interface ToolInfo {
    name: string;
    description: string;
    parameters: Record<string, any>;
    enabled: boolean;
}

// ─── RAG Document ─────────────────────────────────────────────────
export interface RagDocument {
    id: string;
    title: string;
    chunkCount: number;
    characterCount: number;
    createdAt: string;
}

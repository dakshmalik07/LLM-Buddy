/**
 * ═══════════════════════════════════════════════════════════════════
 *  PARALLEL TOOL EXECUTOR
 * ═══════════════════════════════════════════════════════════════════
 *
 *  WHAT IT DOES:
 *  Takes an array of tool calls and runs them ALL at the same time,
 *  instead of one-by-one. Uses Promise.allSettled() so that if one
 *  tool fails, the others still complete.
 *
 *  WHY Promise.allSettled INSTEAD OF Promise.all?
 *
 *  Promise.all:
 *    - If ANY promise rejects, the entire batch fails
 *    - You lose results from tools that succeeded
 *    - Bad for agent because it gets ZERO results
 *
 *  Promise.allSettled:
 *    - Waits for ALL promises to complete (success or failure)
 *    - Each result is either { status: 'fulfilled', value } or
 *      { status: 'rejected', reason }
 *    - Agent gets partial results even if some tools fail
 *    - Much more resilient
 *
 *  PERFORMANCE EXAMPLE:
 *    3 tools, each takes 1 second:
 *    Sequential: 3 seconds total (1 + 1 + 1)
 *    Parallel:   1 second total (all start simultaneously)
 *
 *  WHEN IS THIS USED?
 *  The Planner creates a plan with N steps. If step 1 is "get weather"
 *  and step 2 is "search knowledge base", they don't depend on each
 *  other — so the executor runs both in parallel.
 * ═══════════════════════════════════════════════════════════════════
 */

import toolRegistry from './toolRegistry';

// ─── Types ────────────────────────────────────────────────────────

/** What goes IN: a tool name + arguments */
export interface ParallelToolCall {
    toolName: string;
    args: Record<string, any>;
}

/** What comes OUT: the call info + result/error + timing */
export interface ParallelToolResult {
    toolName: string;
    args: Record<string, any>;
    result: any;
    error?: string;
    durationMs: number;   // how long this specific tool took
}

/** Summary of the entire parallel execution */
export interface ParallelExecutionResult {
    results: ParallelToolResult[];
    totalDurationMs: number;     // wall-clock time for the entire batch
    successCount: number;
    failureCount: number;
}

// ─── The Executor ─────────────────────────────────────────────────

/**
 * executeToolsInParallel() — The main function.
 *
 * Takes an array of { toolName, args } and runs them all at once.
 *
 * Algorithm:
 *   1. Record the batch start time
 *   2. For each tool call, create an async function that:
 *      a. Records the tool start time
 *      b. Calls toolRegistry.executeTool(name, args)
 *      c. Records the tool end time
 *      d. Returns the result + duration
 *   3. Pass ALL these async functions to Promise.allSettled()
 *   4. Process the results array:
 *      - 'fulfilled' → tool succeeded
 *      - 'rejected' → tool failed (capture error message)
 *   5. Return everything with timing info
 */
export async function executeToolsInParallel(
    toolCalls: ParallelToolCall[]
): Promise<ParallelExecutionResult> {
    const batchStart = Date.now();

    console.log(`[ParallelExecutor] Running ${toolCalls.length} tools in parallel: ${toolCalls.map(t => t.toolName).join(', ')}`);

    // Create an array of promises — one per tool call
    const promises = toolCalls.map(async (call): Promise<ParallelToolResult> => {
        const toolStart = Date.now();

        // executeTool returns { result } or { error } — it never throws
        const outcome = await toolRegistry.executeTool(call.toolName, call.args);
        const durationMs = Date.now() - toolStart;

        return {
            toolName: call.toolName,
            args: call.args,
            result: outcome.result ?? null,
            error: outcome.error,
            durationMs,
        };
    });

    // Run ALL promises simultaneously and wait for ALL to complete
    const settled = await Promise.allSettled(promises);

    // Process results
    const results: ParallelToolResult[] = settled.map((outcome, index) => {
        if (outcome.status === 'fulfilled') {
            // Tool completed (might still have an error from executeTool)
            return outcome.value;
        } else {
            // Promise itself was rejected (unexpected error)
            return {
                toolName: toolCalls[index].toolName,
                args: toolCalls[index].args,
                result: null,
                error: outcome.reason?.message || 'Unknown error',
                durationMs: 0,
            };
        }
    });

    const totalDurationMs = Date.now() - batchStart;
    const successCount = results.filter(r => !r.error).length;
    const failureCount = results.filter(r => !!r.error).length;

    console.log(`[ParallelExecutor] Complete: ${successCount} succeeded, ${failureCount} failed, ${totalDurationMs}ms total`);

    return {
        results,
        totalDurationMs,
        successCount,
        failureCount,
    };
}

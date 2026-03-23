/**
 * ═══════════════════════════════════════════════════════════════════
 *  RAG SEARCH TOOL — Bridges RAG Service ↔ Tool Registry
 * ═══════════════════════════════════════════════════════════════════
 *
 *  WHAT IT DOES:
 *  This file does TWO things:
 *    1. Defines the `runRagSearch` function (the tool's execute fn)
 *    2. Registers it in the dynamic tool registry on import
 *
 *  WHY IT'S A SEPARATE FILE:
 *  Each tool lives in its own file under /tools. This keeps the
 *  tool logic separate from the registry infrastructure.
 *  When this file is imported, it auto-registers the rag_search tool.
 *
 *  HOW THE AGENT CALLS IT:
 *  The planner sees this tool's description: "Search the knowledge base"
 *  and decides to include it in the plan when the query involves
 *  information from uploaded documents.
 *
 *  The LLM outputs: { tool: "rag_search", args: { query: "..." } }
 *  The executor calls runRagSearch({ query: "..." })
 *  Which calls ragService.search() → returns matching chunks
 * ═══════════════════════════════════════════════════════════════════
 */

import ragService from '../services/ragService';
import toolRegistry from '../agents/toolRegistry';

export interface RagSearchResult {
    query: string;
    results: {
        text: string;
        relevanceScore: number;
        documentId: string;
    }[];
    totalDocuments: number;
    message: string;
}

/**
 * runRagSearch() — Search the knowledge base for relevant information.
 *
 * This is the function that gets called when the agent decides
 * to use the rag_search tool. It:
 *   1. Calls ragService.search(query) which:
 *      a. Embeds the query using Ollama
 *      b. Compares against all stored chunk vectors
 *      c. Returns top-K most similar chunks
 *   2. Formats the results for the LLM to read
 */
export async function runRagSearch(args: { query: string; top_k?: number }): Promise<RagSearchResult> {
    const { query, top_k } = args;
    const stats = ragService.getStats();

    if (stats.documentCount === 0) {
        return {
            query,
            results: [],
            totalDocuments: 0,
            message: 'No documents in knowledge base. Upload documents first.',
        };
    }

    const searchResults = await ragService.search(query, top_k || 3);

    return {
        query,
        results: searchResults.map(r => ({
            text: r.text,
            relevanceScore: r.score,
            documentId: r.docId,
        })),
        totalDocuments: stats.documentCount,
        message: `Found ${searchResults.length} relevant chunks from ${stats.documentCount} documents`,
    };
}

// ─── Auto-register the RAG tool in the registry ──────────────────
// When this file is imported, the tool gets registered automatically.

toolRegistry.register({
    name: 'rag_search',
    description: 'Search the internal knowledge base for relevant information from uploaded documents. Use this when the user asks about specific topics that may be covered in their uploaded notes, documentation, or articles.',
    parameters: {
        type: 'object',
        properties: {
            query: {
                type: 'string',
                description: 'The search query to find relevant information in the knowledge base',
            },
            top_k: {
                type: 'number',
                description: 'Number of results to return (default: 3)',
            },
        },
        required: ['query'],
    },
    enabled: true,
    execute: (args) => runRagSearch(args as any),
});

console.log('[RAG Tool] rag_search tool registered in tool registry');

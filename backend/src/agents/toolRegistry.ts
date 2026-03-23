/**
 * ═══════════════════════════════════════════════════════════════════
 *  DYNAMIC TOOL REGISTRY
 * ═══════════════════════════════════════════════════════════════════
 *
 *  WHAT IT DOES:
 *  Instead of a hardcoded switch-case (like the old toolRouter.ts),
 *  tools are stored as objects in a Map. Each tool has:
 *    - name        → unique identifier (e.g. "weather")
 *    - description → what the LLM sees so it knows when to call it
 *    - parameters  → JSON Schema so the LLM knows what args to pass
 *    - enabled     → boolean toggle (disabled tools are hidden from the LLM)
 *    - execute     → the actual async function that runs the tool
 *
 *  WHY THIS MATTERS:
 *  - You can add/remove tools at runtime via API without restarting
 *  - Disabled tools are invisible to the LLM (it won't call them)
 *  - The LLM only receives the schemas of ENABLED tools
 *  - This is how production AI platforms (OpenAI Assistants, LangChain)
 *    handle tool management
 *
 *  DESIGN PATTERN: Singleton Registry
 *  - One global instance holds all tools
 *  - Exported as `toolRegistry` (the instance, not the class)
 *  - Thread-safe because Node.js is single-threaded
 * ═══════════════════════════════════════════════════════════════════
 */

import { ToolDefinition } from '../types';
import { runCalculator } from '../tools/calculatorTool';
import { runWeather } from '../tools/weatherTool';
import { runFootball } from '../tools/footballTool';

// ─── The shape of every tool stored in the registry ───────────────
export interface RegisteredTool {
    name: string;
    description: string;
    parameters: Record<string, any>;   // JSON Schema object
    enabled: boolean;
    execute: (args: Record<string, any>) => Promise<any>;
}

// ─── Public-facing info (no execute function — safe to send to frontend) ──
export interface ToolInfo {
    name: string;
    description: string;
    parameters: Record<string, any>;
    enabled: boolean;
}

// ─── The Registry Class ───────────────────────────────────────────
class ToolRegistry {
    /**
     * Internal store: Map<toolName, RegisteredTool>
     * Using a Map gives us O(1) lookup by name.
     */
    private tools = new Map<string, RegisteredTool>();

    /**
     * register() — Add a new tool to the registry.
     *
     * If a tool with the same name already exists, it gets overwritten.
     * This lets you "hot-swap" a tool's implementation without removing first.
     */
    register(tool: RegisteredTool): void {
        this.tools.set(tool.name, tool);
        console.log(`[ToolRegistry] Registered tool: "${tool.name}" (enabled: ${tool.enabled})`);
    }

    /**
     * unregister() — Remove a tool entirely.
     *
     * Returns true if the tool existed and was removed, false if not found.
     */
    unregister(name: string): boolean {
        const existed = this.tools.has(name);
        this.tools.delete(name);
        if (existed) console.log(`[ToolRegistry] Unregistered tool: "${name}"`);
        return existed;
    }

    /**
     * setEnabled() — Toggle a tool on/off.
     *
     * When disabled, the tool stays in the registry but is hidden from
     * the LLM. This is useful for temporarily pausing a tool (e.g. when
     * an external API is down) without losing its configuration.
     */
    setEnabled(name: string, enabled: boolean): boolean {
        const tool = this.tools.get(name);
        if (!tool) return false;
        tool.enabled = enabled;
        console.log(`[ToolRegistry] Tool "${name}" ${enabled ? 'enabled' : 'disabled'}`);
        return true;
    }

    /**
     * getTool() — Get a tool by name (or undefined if not found).
     */
    getTool(name: string): RegisteredTool | undefined {
        return this.tools.get(name);
    }

    /**
     * getEnabledTools() — Returns only enabled tools.
     *
     * This is what the agent loop uses — the LLM never sees disabled tools.
     */
    getEnabledTools(): RegisteredTool[] {
        return Array.from(this.tools.values()).filter(t => t.enabled);
    }

    /**
     * getAllTools() — Returns ALL tools (enabled + disabled).
     *
     * Used by the admin UI to show the full registry with toggle switches.
     */
    getAllTools(): RegisteredTool[] {
        return Array.from(this.tools.values());
    }

    /**
     * getToolInfoList() — Returns safe-to-serialize info (no execute fn).
     *
     * This is sent to the frontend — we strip the execute function
     * because functions can't be serialized to JSON.
     */
    getToolInfoList(): ToolInfo[] {
        return this.getAllTools().map(({ name, description, parameters, enabled }) => ({
            name, description, parameters, enabled,
        }));
    }

    /**
     * getToolDefinitions() — Returns Ollama-compatible tool definitions.
     *
     * These are passed directly to ollama.chat({ tools: [...] }).
     * Only ENABLED tools are included — this is the key mechanism that
     * hides disabled tools from the LLM.
     *
     * Format matches Ollama's native function calling spec:
     * { type: "function", function: { name, description, parameters } }
     */
    getToolDefinitions(): ToolDefinition[] {
        return this.getEnabledTools().map(tool => ({
            type: 'function',
            function: {
                name: tool.name,
                description: tool.description,
                parameters: tool.parameters,
            },
        }));
    }

    /**
     * executeTool() — Look up a tool by name and run it.
     *
     * Returns { result } on success, or { error } on failure.
     * This is the single entry point for all tool execution —
     * no more switch-case needed.
     */
    async executeTool(name: string, args: Record<string, any>): Promise<{ result?: any; error?: string }> {
        const tool = this.tools.get(name);

        if (!tool) {
            return { error: `Unknown tool: "${name}". Available: ${this.getEnabledTools().map(t => t.name).join(', ')}` };
        }

        if (!tool.enabled) {
            return { error: `Tool "${name}" is currently disabled.` };
        }

        try {
            const result = await tool.execute(args);
            return { result };
        } catch (err: any) {
            return { error: err.message };
        }
    }
}

// ─── Create the singleton instance ────────────────────────────────
const toolRegistry = new ToolRegistry();

// ─── Pre-register the built-in tools ──────────────────────────────
// These are the same 3 tools from the original project, now registered
// through the dynamic registry instead of a hardcoded switch.

toolRegistry.register({
    name: 'calculator',
    description: 'Evaluates mathematical expressions, arithmetic, compound interest, and financial calculations. Use this for any math question.',
    parameters: {
        type: 'object',
        properties: {
            expression: {
                type: 'string',
                description: 'The math expression to evaluate. Examples: "2 + 2", "15% of 250", "1000 * (1 + 0.05)^10"',
            },
        },
        required: ['expression'],
    },
    enabled: true,
    execute: (args) => runCalculator(args as any),
});

toolRegistry.register({
    name: 'weather',
    description: 'Gets current weather for any city in the world. Use this when the user asks about weather, temperature, or climate conditions.',
    parameters: {
        type: 'object',
        properties: {
            city: {
                type: 'string',
                description: 'The city name to get weather for. Example: "Tokyo", "London", "New York"',
            },
        },
        required: ['city'],
    },
    enabled: true,
    execute: (args) => runWeather(args as any),
});

toolRegistry.register({
    name: 'football',
    description: 'Gets football/soccer statistics including player stats, top scorers, and league winners via standings. Use for any football-related query.',
    parameters: {
        type: 'object',
        properties: {
            query_type: {
                type: 'string',
                enum: ['top_scorers', 'player_search', 'league_winner'],
                description: 'Type of football query',
            },
            league_id: {
                type: 'number',
                description: 'League ID: 39=Premier League (England), 140=La Liga (Spain), 61=Ligue 1 (France), 135=Serie A (Italy), 78=Bundesliga (Germany)',
            },
            player_name: {
                type: 'string',
                description: 'Player name to search for (for player_search query type)',
            },
            season: {
                type: 'number',
                description: 'Season year, e.g. 2024',
            },
        },
        required: ['query_type'],
    },
    enabled: true,
    execute: (args) => runFootball(args as any),
});

export default toolRegistry;

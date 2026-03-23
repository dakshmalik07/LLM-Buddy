import { ToolDefinition } from '../types';

// Tool JSON schemas — used for the /tools endpoint (user-facing documentation)
export interface ToolSchema {
    name: string;
    description: string;
    parameters: Record<string, any>;
}

export const calculatorSchema: ToolSchema = {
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
};



export const weatherSchema: ToolSchema = {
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
};

export const footballSchema: ToolSchema = {
    name: 'football',
    description: 'Gets football/soccer statistics including player stats, top scorers, and league standings. Use for any football-related query.',
    parameters: {
        type: 'object',
        properties: {
            query_type: {
                type: 'string',
                enum: ['top_scorers', 'player_search'],
                description: 'Type of football query',
            },
            league_id: {
                type: 'number',
                description: 'League ID: 39=Premier League, 140=La Liga, 135=Serie A, 78=Bundesliga',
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
};

export const TOOL_SCHEMAS: ToolSchema[] = [calculatorSchema, weatherSchema, footballSchema];

// ── Native Function Calling definitions ──────────────────────────────────────
// Passed directly to the Ollama `tools` parameter — the model knows how to call
// them without any special prompt engineering.
export const TOOL_DEFINITIONS: ToolDefinition[] = TOOL_SCHEMAS.map((s) => ({
    type: 'function',
    function: {
        name: s.name,
        description: s.description,
        parameters: s.parameters,
    },
}));

// Simple system prompt — no TOOL_CALL string tricks needed with native calling.
export const buildToolPrompt = (): string =>
    `You are an AI assistant. You MUST use the provided tools to answer the user's questions about weather, football, and math. 
Do not guess or use your own knowledge for these topics. Always call a tool.
Do not output raw JSON or code blocks manually; use your native function calling capability.
When replying after a tool result, write a natural-language answer based on the tool data.`;


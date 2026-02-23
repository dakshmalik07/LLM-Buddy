// Tool JSON schemas - sent to LLM in system prompt so it knows what tools exist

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

// Builds the tool definitions section of the system prompt
export const buildToolPrompt = (): string => {
    const schemasJson = JSON.stringify(TOOL_SCHEMAS, null, 2);
    return `You are a helpful AI assistant with access to tools for real-time data.

AVAILABLE TOOLS:
${schemasJson}

HOW TO USE TOOLS — follow these rules strictly:

PHASE 1 — When you need real-time data:
Output ONLY this, on a single line, nothing else before or after it:
TOOL_CALL: {"tool": "<tool_name>", "args": {<arguments>}}

PHASE 2 — After you receive a message starting with "Tool":
You are in ANSWER phase. Rules:
- NEVER output another TOOL_CALL line.
- Write a clear, friendly, natural language answer using the tool result.
- If the tool returned an error, explain it simply in plain English.
- No JSON, no code blocks, no TOOL_CALL — just a helpful response.

GENERAL:
- If you can answer from general knowledge (e.g. simple math), do so directly without a tool.
- Never fabricate real-time data such as weather or sports stats.`;
};

import { runCalculator } from '../tools/calculatorTool';
import { runWeather } from '../tools/weatherTool';
import { runFootball } from '../tools/footballTool';

export type ToolName = 'calculator' | 'weather' | 'football';

export interface ToolCallResult {
    toolName: ToolName;
    args: Record<string, any>;
    result: any;
    error?: string;
}

export async function routeTool(toolName: string, args: Record<string, any>): Promise<ToolCallResult> {
    const base = { toolName: toolName as ToolName, args };

    try {
        switch (toolName) {
            case 'calculator':
                return { ...base, result: await runCalculator(args as any) };
            case 'weather':
                return { ...base, result: await runWeather(args as any) };
            case 'football':
                return { ...base, result: await runFootball(args as any) };
            default:
                throw new Error(`Unknown tool: "${toolName}". Available tools: calculator, weather, football`);
        }
    } catch (error: any) {
        return { ...base, result: null, error: error.message };
    }
}

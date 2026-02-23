import { evaluate } from 'mathjs';

export interface CalculatorResult {
    expression: string;
    result: number | string;
    formatted: string;
}

export async function runCalculator(args: { expression: string }): Promise<CalculatorResult> {
    const { expression } = args;

    try {
        // Handle percentage expressions like "15% of 250"
        const normalised = expression
            .replace(/(\d+(?:\.\d+)?)%\s+of\s+(\d+(?:\.\d+)?)/gi, '($1/100)*$2')
            .replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');

        const result = evaluate(normalised);
        const formatted = typeof result === 'number'
            ? Number.isInteger(result) ? result.toString() : result.toFixed(4)
            : String(result);

        return { expression, result, formatted };
    } catch (error) {
        throw new Error(`Could not evaluate expression: "${expression}". Please use standard math syntax.`);
    }
}

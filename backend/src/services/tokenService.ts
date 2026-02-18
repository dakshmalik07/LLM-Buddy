export class TokenService {
    static estimateTokens(text: string): number {
        if (!text) return 0;

        const charEstimate = Math.ceil(text.length / 4);
        const wordEstimate = Math.ceil(text.split(/\s+/).length * 1.3);

        return Math.ceil((charEstimate + wordEstimate) / 2);
    }

    static analyzeTokens(text: string) {
        const estimatedTokens = this.estimateTokens(text);
        const characterCount = text.length;
        const wordCount = text.split(/\s+/).filter(word => word.length > 0).length;

        return {
            estimatedTokens,
            characterCount,
            wordCount,
            costEstimate: this.calculateCost(estimatedTokens),
        };
    }

    static calculateCost(tokens: number) {
        const inputCostPer1k = 0.001;
        const outputCostPer1k = 0.002;

        return {
            inputCost: (tokens / 1000) * inputCostPer1k,
            outputCostPer1k,
            currency: 'USD',
        };
    }
}

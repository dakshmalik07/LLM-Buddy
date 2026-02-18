import React, { useState, useEffect } from 'react';
import { analyzeTokens } from '../lib/api';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

const sampleTexts = [
    'Hello, world!',
    'The quick brown fox jumps over the lazy dog.',
    'Artificial Intelligence is transforming the world.',
    `Large Language Models (LLMs) are deep learning algorithms that can recognize, summarize, translate, predict, and generate text and other content based on knowledge gained from massive datasets. LLMs are among the most successful applications of transformer models.`,
];

const TokenVisualization: React.FC = () => {
    const [text, setText] = useState('');
    const [analysis, setAnalysis] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleAnalyze = async () => {
        if (!text.trim()) {
            setError('Please enter some text');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const response = await analyzeTokens(text);
            setAnalysis(response.data);
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to analyze tokens');
        } finally {
            setLoading(false);
        }
    };

    // Auto-analyze when text changes (debounced)
    useEffect(() => {
        if (!text.trim()) {
            setAnalysis(null);
            return;
        }

        const timer = setTimeout(() => {
            handleAnalyze();
        }, 500);

        return () => clearTimeout(timer);
    }, [text]);

    return (
        <div className="container mx-auto px-4 py-8">
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-4xl font-bold mb-4 gradient-text">🔢 Token Visualization</h1>
                <p className="text-white/70 text-lg">
                    Understand how text is broken into tokens and estimate costs and latency for LLM API calls.
                </p>
            </div>

            {/* Quick Examples */}
            <div className="card mb-8">
                <h2 className="text-2xl font-semibold mb-4">Quick Examples</h2>
                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-3">
                    {sampleTexts.map((sample, index) => (
                        <button
                            key={index}
                            onClick={() => setText(sample)}
                            className="btn-secondary text-left text-sm"
                        >
                            <p className="truncate">{sample}</p>
                        </button>
                    ))}
                </div>
            </div>

            {/* Input */}
            <div className="card mb-8">
                <h2 className="text-2xl font-semibold mb-4">Your Text</h2>
                <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    className="input-field min-h-[200px]"
                    placeholder="Enter or paste your text here to see token analysis..."
                />
            </div>

            {/* Analysis */}
            {loading && <LoadingSpinner message="Analyzing..." />}
            {error && <ErrorMessage message={error} />}

            {analysis && (
                <div className="space-y-6 animate-fade-in">
                    {/* Token Count */}
                    <div className="grid md:grid-cols-3 gap-4">
                        <div className="card text-center bg-gradient-to-br from-blue-500/20 to-purple-500/20 border-blue-500/30">
                            <div className="text-5xl font-bold gradient-text mb-2">{analysis.estimatedTokens}</div>
                            <p className="text-white/70">Estimated Tokens</p>
                        </div>
                        <div className="card text-center">
                            <div className="text-5xl font-bold text-white mb-2">{analysis.characterCount}</div>
                            <p className="text-white/70">Characters</p>
                        </div>
                        <div className="card text-center">
                            <div className="text-5xl font-bold text-white mb-2">{analysis.wordCount}</div>
                            <p className="text-white/70">Words</p>
                        </div>
                    </div>

                    {/* Cost Estimation */}
                    <div className="card">
                        <h3 className="text-xl font-semibold mb-4">Cost Estimation</h3>
                        <div className="grid md:grid-cols-2 gap-6">
                            <div className="space-y-3">
                                <div className="flex justify-between items-center">
                                    <span className="text-white/70">Input Cost (per 1K tokens)</span>
                                    <span className="font-mono text-green-400">
                                        ${analysis.costEstimate.inputCost.toFixed(6)}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-white/70">Your Input Cost</span>
                                    <span className="font-mono text-white font-semibold">
                                        ${(analysis.costEstimate.inputCost * analysis.estimatedTokens / 1000).toFixed(6)}
                                    </span>
                                </div>
                            </div>
                            <div className="space-y-3">
                                <div className="flex justify-between items-center">
                                    <span className="text-white/70">Output Cost (per 1K tokens)</span>
                                    <span className="font-mono text-yellow-400">
                                        ${analysis.costEstimate.outputCostPer1k.toFixed(6)}
                                    </span>
                                </div>
                                <p className="text-xs text-white/50">
                                    * These are example costs. Actual pricing varies by provider and model.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Token Breakdown */}
                    <div className="card">
                        <h3 className="text-xl font-semibold mb-4">Token Breakdown</h3>
                        <div className="space-y-3">
                            <div className="flex items-center gap-4">
                                <div className="flex-1">
                                    <div className="flex justify-between mb-1">
                                        <span className="text-sm text-white/70">Tokens per Character</span>
                                        <span className="text-sm font-mono">
                                            ~{(analysis.estimatedTokens / analysis.characterCount).toFixed(2)}
                                        </span>
                                    </div>
                                    <div className="w-full bg-white/10 rounded-full h-2">
                                        <div className="bg-blue-500 h-2 rounded-full" style={{ width: '25%' }}></div>
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <div className="flex-1">
                                    <div className="flex justify-between mb-1">
                                        <span className="text-sm text-white/70">Tokens per Word</span>
                                        <span className="text-sm font-mono">
                                            ~{(analysis.estimatedTokens / analysis.wordCount).toFixed(2)}
                                        </span>
                                    </div>
                                    <div className="w-full bg-white/10 rounded-full h-2">
                                        <div className="bg-purple-500 h-2 rounded-full" style={{ width: '75%' }}></div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Educational Content */}
            <div className="grid md:grid-cols-2 gap-6 mt-8">
                <div className="card bg-pink-500/10 border-pink-500/30">
                    <h3 className="text-xl font-semibold mb-3">What are Tokens?</h3>
                    <div className="space-y-3 text-white/80 text-sm">
                        <p>
                            Tokens are the basic units that LLMs process. A token can be a word, part of a word,
                            or even a single character, depending on the language and context.
                        </p>
                        <p className="font-semibold text-white">Examples:</p>
                        <ul className="list-disc list-inside space-y-1 ml-2">
                            <li>"Hello" = 1 token</li>
                            <li>"ChatGPT" = 2 tokens ("Chat" + "GPT")</li>
                            <li>"Let's" = 2 tokens ("Let" + "'s")</li>
                            <li>"🚀" = 1-2 tokens (emojis vary)</li>
                        </ul>
                        <p className="text-xs text-white/60 mt-3">
                            Rule of thumb: 1 token ≈ 4 characters or 0.75 words in English
                        </p>
                    </div>
                </div>

                <div className="card bg-orange-500/10 border-orange-500/30">
                    <h3 className="text-xl font-semibold mb-3">Why Tokens Matter</h3>
                    <div className="space-y-2 text-white/80 text-sm">
                        <div className="p-3 bg-white/5 rounded-lg">
                            <p className="font-semibold text-white mb-1">💰 Cost</p>
                            <p>LLM API pricing is based on tokens. More tokens = higher cost.</p>
                        </div>
                        <div className="p-3 bg-white/5 rounded-lg">
                            <p className="font-semibold text-white mb-1">⚡ Latency</p>
                            <p>Models generate ~50-100 tokens/second. More tokens = longer response time.</p>
                        </div>
                        <div className="p-3 bg-white/5 rounded-lg">
                            <p className="font-semibold text-white mb-1">📏 Context Limits</p>
                            <p>Models have maximum token limits. GPT-4 ranges from 8K to 128K tokens.</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="card mt-6 bg-blue-500/10 border-blue-500/30">
                <h3 className="text-xl font-semibold mb-3">Optimization Tips</h3>
                <div className="grid md:grid-cols-2 gap-4 text-sm text-white/80">
                    <div>
                        <p className="font-semibold text-white mb-2">Reduce Costs:</p>
                        <ul className="list-disc list-inside space-y-1 ml-2">
                            <li>Use concise prompts</li>
                            <li>Implement caching for repeated queries</li>
                            <li>Choose appropriate models (smaller when possible)</li>
                            <li>Batch similar requests</li>
                        </ul>
                    </div>
                    <div>
                        <p className="font-semibold text-white mb-2">Improve Performance:</p>
                        <ul className="list-disc list-inside space-y-1 ml-2">
                            <li>Use streaming for better UX</li>
                            <li>Set max_tokens to control response length</li>
                            <li>Preprocess inputs to remove unnecessary text</li>
                            <li>Monitor token usage in production</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TokenVisualization;

import React, { useState } from 'react';
import { testTemperature } from '../lib/api';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

const TemperaturePlayground: React.FC = () => {
    const [prompt, setPrompt] = useState('Write a creative story about a cat');
    const [temperature, setTemperature] = useState(0.7);
    const [compareMode, setCompareMode] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [results, setResults] = useState<any[]>([]);

    const handleGenerate = async () => {
        if (!prompt.trim()) {
            setError('Please enter a prompt');
            return;
        }

        setLoading(true);
        setError('');
        setResults([]);

        try {
            const temperatures = compareMode ? [0.1, 0.7, 1.5] : [temperature];
            const response = await testTemperature(prompt, temperatures);
            setResults(response.data.outputs);
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to generate responses');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container mx-auto px-4 py-8">
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-4xl font-bold mb-4 gradient-text">🌡️ Temperature Playground</h1>
                <p className="text-white/70 text-lg">
                    Experiment with different temperature settings and see how they affect the randomness and creativity of LLM outputs.
                </p>
            </div>

            {/* Controls */}
            <div className="card mb-8">
                <h2 className="text-2xl font-semibold mb-4">Configuration</h2>

                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-white/80 mb-2">Prompt</label>
                        <textarea
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            className="input-field min-h-[100px] resize-y"
                            placeholder="Enter your prompt here..."
                        />
                    </div>

                    <div className="flex items-center gap-4">
                        <input
                            type="checkbox"
                            id="compareMode"
                            checked={compareMode}
                            onChange={(e) => setCompareMode(e.target.checked)}
                            className="w-5 h-5 rounded"
                        />
                        <label htmlFor="compareMode" className="text-white/80 cursor-pointer">
                            Compare multiple temperatures (0.1, 0.7, 1.5)
                        </label>
                    </div>

                    {!compareMode && (
                        <div>
                            <label className="block text-sm font-medium text-white/80 mb-2">
                                Temperature: <span className="text-blue-400 font-bold">{temperature.toFixed(2)}</span>
                            </label>
                            <input
                                type="range"
                                min="0"
                                max="2"
                                step="0.1"
                                value={temperature}
                                onChange={(e) => setTemperature(parseFloat(e.target.value))}
                                className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer"
                            />
                            <div className="flex justify-between text-xs text-white/50 mt-1">
                                <span>Deterministic (0.0)</span>
                                <span>Balanced (1.0)</span>
                                <span>Creative (2.0)</span>
                            </div>
                        </div>
                    )}

                    <button onClick={handleGenerate} disabled={loading} className="btn-primary w-full md:w-auto">
                        {loading ? 'Generating...' : 'Generate Response'}
                    </button>
                </div>
            </div>

            {/* Results */}
            {loading && <LoadingSpinner message="Generating responses..." />}
            {error && <ErrorMessage message={error} onRetry={handleGenerate} />}

            {results.length > 0 && (
                <div className="space-y-6">
                    <h2 className="text-2xl font-semibold">Results</h2>
                    <div className={`grid gap-6 ${results.length > 1 ? 'md:grid-cols-3' : ''}`}>
                        {results.map((result, index) => (
                            <div key={index} className="card animate-fade-in" style={{ animationDelay: `${index * 0.1}s` }}>
                                <div className="flex justify-between items-center mb-4">
                                    <h3 className="text-lg font-semibold">Temperature: {result.temperature}</h3>
                                    <span className="text-sm text-white/60">{result.tokenCount} tokens</span>
                                </div>
                                <div className="bg-black/30 rounded-lg p-4">
                                    <p className="text-white/90 whitespace-pre-wrap leading-relaxed">{result.response}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Educational Content */}
            <div className="card mt-8 bg-blue-500/10 border-blue-500/30">
                <h3 className="text-xl font-semibold mb-3 flex items-center gap-2">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    What is Temperature?
                </h3>
                <div className="space-y-3 text-white/80">
                    <p>
                        Temperature controls the randomness of the model's output. It's a sampling parameter that affects how the model
                        selects the next token from the probability distribution.
                    </p>
                    <ul className="list-disc list-inside space-y-2 ml-4">
                        <li><strong>Low (0.0-0.3):</strong> Deterministic, consistent, focused. Good for factual tasks, code generation, translations.</li>
                        <li><strong>Medium (0.4-0.8):</strong> Balanced creativity and coherence. Good for general chat, content writing.</li>
                        <li><strong>High (0.9-2.0):</strong> Creative, diverse, unpredictable. Good for brainstorming, creative writing.</li>
                    </ul>
                    <div className="mt-4 p-4 bg-white/5 rounded-lg">
                        <p className="font-semibold text-white mb-2">Industry Use Case:</p>
                        <p>
                            ChatGPT uses different temperatures for different tasks: low for code completion, medium for conversation,
                            and higher for creative tasks. Knowing when to adjust temperature is crucial for building quality AI products.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TemperaturePlayground;

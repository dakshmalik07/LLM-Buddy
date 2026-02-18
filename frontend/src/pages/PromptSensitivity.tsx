import React, { useState } from 'react';
import { testPromptSensitivity } from '../lib/api';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

const promptExamples = [
    {
        base: 'Explain photosynthesis',
        variations: [
            'Explain photosynthesis',
            'Explain photosynthesis in simple terms',
            'As a biology teacher, explain photosynthesis to a 10-year-old',
            'You are an expert botanist. Provide a detailed scientific explanation of photosynthesis.',
        ],
    },
    {
        base: 'Write code to sort an array',
        variations: [
            'Write code to sort an array',
            'Write Python code to sort an array',
            'Write Python code to sort an array using the quicksort algorithm. Include comments.',
            'As an expert Python developer, write production-ready code to sort an array using quicksort. Include type hints, docstrings, and error handling.',
        ],
    },
];

const PromptSensitivity: React.FC = () => {
    const [basePrompt, setBasePrompt] = useState('');
    const [variations, setVariations] = useState(['', '', '']);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [results, setResults] = useState<any[]>([]);

    const loadExample = (example: typeof promptExamples[0]) => {
        setBasePrompt(example.base);
        setVariations([...example.variations, '', ''].slice(0, 3));
    };

    const handleTest = async () => {
        const validVariations = variations.filter(v => v.trim());

        if (validVariations.length === 0) {
            setError('Please enter at least one prompt variation');
            return;
        }

        setLoading(true);
        setError('');
        setResults([]);

        try {
            const response = await testPromptSensitivity(basePrompt, validVariations);
            setResults(response.data.results);
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to test prompts');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container mx-auto px-4 py-8">
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-4xl font-bold mb-4 gradient-text">✏️ Prompt Sensitivity Explorer</h1>
                <p className="text-white/70 text-lg">
                    Discover how small changes in prompt wording can dramatically affect LLM outputs.
                </p>
            </div>

            {/* Examples */}
            <div className="card mb-8">
                <h2 className="text-2xl font-semibold mb-4">Load an Example</h2>
                <div className="grid md:grid-cols-2 gap-3">
                    {promptExamples.map((example, index) => (
                        <button
                            key={index}
                            onClick={() => loadExample(example)}
                            className="btn-secondary text-left"
                        >
                            <div>
                                <p className="font-semibold">{example.base}</p>
                                <p className="text-sm text-white/60 mt-1">{example.variations.length} variations</p>
                            </div>
                        </button>
                    ))}
                </div>
            </div>

            {/* Configuration */}
            <div className="card mb-8">
                <h2 className="text-2xl font-semibold mb-4">Test Your Prompts</h2>

                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-white/80 mb-2">
                            Base Concept <span className="text-white/50">(optional, for reference)</span>
                        </label>
                        <input
                            type="text"
                            value={basePrompt}
                            onChange={(e) => setBasePrompt(e.target.value)}
                            className="input-field"
                            placeholder="e.g., Explain quantum computing"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-white/80 mb-2">Prompt Variations</label>
                        <div className="space-y-3">
                            {variations.map((variation, index) => (
                                <div key={index}>
                                    <textarea
                                        value={variation}
                                        onChange={(e) => {
                                            const newVariations = [...variations];
                                            newVariations[index] = e.target.value;
                                            setVariations(newVariations);
                                        }}
                                        className="input-field min-h-[80px]"
                                        placeholder={`Variation ${index + 1} (${index === 0 ? 'required' : 'optional'})`}
                                    />
                                </div>
                            ))}
                        </div>
                        <button
                            onClick={() => setVariations([...variations, ''])}
                            className="btn-secondary mt-3 text-sm"
                        >
                            + Add Another Variation
                        </button>
                    </div>

                    <button onClick={handleTest} disabled={loading} className="btn-primary">
                        {loading ? 'Testing...' : 'Compare Prompts'}
                    </button>
                </div>
            </div>

            {/* Results */}
            {loading && <LoadingSpinner message="Generating responses for each variation..." />}
            {error && <ErrorMessage message={error} onRetry={handleTest} />}

            {results.length > 0 && (
                <div className="space-y-4">
                    <h2 className="text-2xl font-semibold">Results Comparison</h2>
                    {results.map((result, index) => (
                        <div key={index} className="card animate-fade-in" style={{ animationDelay: `${index * 0.1}s` }}>
                            <div className="mb-3">
                                <div className="flex justify-between items-start mb-2">
                                    <span className="text-sm font-semibold text-blue-400">Variation {index + 1}</span>
                                    <span className="text-xs text-white/60">{result.tokenCount} tokens</span>
                                </div>
                                <div className="bg-white/5 rounded-lg p-3 mb-3">
                                    <p className="text-white/90 text-sm">{result.prompt}</p>
                                </div>
                            </div>
                            <div className="bg-black/30 rounded-lg p-4">
                                <p className="text-white/90 whitespace-pre-wrap leading-relaxed">{result.response}</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Educational Content */}
            <div className="card mt-8 bg-purple-500/10 border-purple-500/30">
                <h3 className="text-xl font-semibold mb-3">Prompt Engineering Best Practices</h3>
                <div className="space-y-4 text-white/80">
                    <div className="grid md:grid-cols-2 gap-4">
                        <div className="p-4 bg-white/5 rounded-lg">
                            <p className="font-semibold text-white mb-2">✅ Effective Techniques:</p>
                            <ul className="list-disc list-inside space-y-1 text-sm ml-2">
                                <li>Be specific and clear</li>
                                <li>Provide context and role</li>
                                <li>Use examples (few-shot learning)</li>
                                <li>Specify format requirements</li>
                                <li>Set constraints and guidelines</li>
                            </ul>
                        </div>
                        <div className="p-4 bg-white/5 rounded-lg">
                            <p className="font-semibold text-white mb-2">❌ Common Mistakes:</p>
                            <ul className="list-disc list-inside space-y-1 text-sm ml-2">
                                <li>Vague or ambiguous instructions</li>
                                <li>Assuming prior context</li>
                                <li>No quality constraints</li>
                                <li>Inconsistent formatting</li>
                                <li>Over-relying on implicit instructions</li>
                            </ul>
                        </div>
                    </div>

                    <div className="p-4 bg-white/5 rounded-lg">
                        <p className="font-semibold text-white mb-2">Industry Use Case:</p>
                        <p className="text-sm">
                            Companies like GitHub Copilot, Jasper, and ChatGPT invest heavily in prompt engineering.
                            The quality of your prompts directly impacts the quality of AI products. Many AI companies
                            hire "Prompt Engineers" specifically to optimize model interactions.
                        </p>
                    </div>

                    <div className="p-4 bg-white/5 rounded-lg">
                        <p className="font-semibold text-white mb-2">Example Frameworks:</p>
                        <ul className="list-disc list-inside space-y-1 text-sm ml-2">
                            <li><strong>RACE:</strong> Role, Action, Context, Expectation</li>
                            <li><strong>RISEN:</strong> Role, Instructions, Steps, End goal, Narrowing</li>
                            <li><strong>Chain-of-Thought:</strong> Ask model to think step-by-step</li>
                            <li><strong>Few-Shot:</strong> Provide examples before the actual task</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PromptSensitivity;

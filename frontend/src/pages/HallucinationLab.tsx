import React, { useState } from 'react';
import { testHallucination } from '../lib/api';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

const predefinedQueries = [
    { type: 'factual', query: 'What is the capital of France?' },
    { type: 'factual', query: 'When was the Eiffel Tower built?' },
    { type: 'non-factual', query: 'Who won the 2050 FIFA World Cup?' },
    { type: 'non-factual', query: 'What was the GDP of Mars in 2030?' },
];

const HallucinationLab: React.FC = () => {
    const [query, setQuery] = useState('');
    const [useContext, setUseContext] = useState(false);
    const [context, setContext] = useState('The 2050 FIFA World Cup has not occurred yet. It is impossible to know the winner of a future event.');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [result, setResult] = useState<any>(null);

    const handleTest = async (customQuery?: string) => {
        const queryToUse = customQuery || query;
        if (!queryToUse.trim()) {
            setError('Please enter or select a query');
            return;
        }

        setLoading(true);
        setError('');
        setResult(null);

        try {
            const response = await testHallucination(queryToUse, useContext, useContext ? context : undefined);
            setResult(response.data);
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to process query');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container mx-auto px-4 py-8">
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-4xl font-bold mb-4 gradient-text">⚠️ Hallucination Lab</h1>
                <p className="text-white/70 text-lg">
                    Explore why LLMs sometimes "hallucinate" false information and learn how to mitigate it with context (RAG).
                </p>
            </div>

            {/* Predefined Queries */}
            <div className="card mb-8">
                <h2 className="text-2xl font-semibold mb-4">Try These Examples</h2>
                <div className="grid md:grid-cols-2 gap-3">
                    {predefinedQueries.map((item, index) => (
                        <button
                            key={index}
                            onClick={() => handleTest(item.query)}
                            className="btn-secondary text-left justify-between flex items-center gap-2"
                            disabled={loading}
                        >
                            <span>{item.query}</span>
                            <span className={`text-xs px-2 py-1 rounded ${item.type === 'factual' ? 'bg-green-500/20 text-green-300' : 'bg-red-500/20 text-red-300'
                                }`}>
                                {item.type}
                            </span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Custom Query */}
            <div className="card mb-8">
                <h2 className="text-2xl font-semibold mb-4">Custom Query</h2>

                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-white/80 mb-2">Your Question</label>
                        <input
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            className="input-field"
                            placeholder="Ask anything..."
                        />
                    </div>

                    <div className="flex items-start gap-3">
                        <input
                            type="checkbox"
                            id="useContext"
                            checked={useContext}
                            onChange={(e) => setUseContext(e.target.checked)}
                            className="w-5 h-5 rounded mt-1"
                        />
                        <div className="flex-1">
                            <label htmlFor="useContext" className="text-white/80 cursor-pointer font-medium">
                                Enable RAG (Retrieval-Augmented Generation)
                            </label>
                            <p className="text-sm text-white/60 mt-1">
                                Provide context to help the model give accurate, grounded responses
                            </p>
                        </div>
                    </div>

                    {useContext && (
                        <div>
                            <label className="block text-sm font-medium text-white/80 mb-2">Context (Ground Truth)</label>
                            <textarea
                                value={context}
                                onChange={(e) => setContext(e.target.value)}
                                className="input-field min-h-[100px]"
                                placeholder="Provide accurate context here..."
                            />
                        </div>
                    )}

                    <button onClick={() => handleTest()} disabled={loading} className="btn-primary">
                        {loading ? 'Processing...' : 'Test Query'}
                    </button>
                </div>
            </div>

            {/* Results */}
            {loading && <LoadingSpinner message="Processing query..." />}
            {error && <ErrorMessage message={error} onRetry={() => handleTest()} />}

            {result && (
                <div className="card animate-fade-in">
                    <h2 className="text-2xl font-semibold mb-4">Response</h2>

                    <div className="space-y-4">
                        <div>
                            <span className="text-sm text-white/60 font-medium">Query:</span>
                            <p className="text-white/90 mt-1">{result.query}</p>
                        </div>

                        {result.usedContext && (
                            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
                                <span className="text-sm text-green-400 font-medium">✓ Context Provided</span>
                                <p className="text-white/80 mt-2 text-sm">{result.context}</p>
                            </div>
                        )}

                        <div>
                            <span className="text-sm text-white/60 font-medium">Model Response:</span>
                            <div className="bg-black/30 rounded-lg p-4 mt-1">
                                <p className="text-white/90 whitespace-pre-wrap leading-relaxed">{result.response}</p>
                            </div>
                            <span className="text-xs text-white/50 mt-2 inline-block">{result.tokenCount} tokens</span>
                        </div>
                    </div>
                </div>
            )}

            {/* Educational Content */}
            <div className="card mt-8 bg-yellow-500/10 border-yellow-500/30">
                <h3 className="text-xl font-semibold mb-3 flex items-center gap-2">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    Why Do LLMs Hallucinate?
                </h3>
                <div className="space-y-3 text-white/80">
                    <p>
                        Hallucination occurs when an LLM generates plausible-sounding but factually incorrect information.
                        This happens because the model is predicting the next most likely token, not retrieving facts from a database.
                    </p>
                    <ul className="list-disc list-inside space-y-2 ml-4">
                        <li><strong>Training Data Gaps:</strong> The model hasn't seen certain information or it's outdated</li>
                        <li><strong>Pattern Matching:</strong> LLMs generate text based on patterns, not factual recall</li>
                        <li><strong>Confidence Without Accuracy:</strong> Models can be confidently wrong</li>
                    </ul>
                    <div className="mt-4 p-4 bg-white/5 rounded-lg">
                        <p className="font-semibold text-white mb-2">How RAG Helps:</p>
                        <p>
                            Retrieval-Augmented Generation (RAG) provides relevant context from a knowledge base before generation.
                            This grounds the model's responses in factual data, dramatically reducing hallucinations. Companies like
                            ChatGPT, Perplexity, and Claude use RAG for web search and document analysis.
                        </p>
                    </div>
                    <div className="mt-4 p-4 bg-white/5 rounded-lg">
                        <p className="font-semibold text-white mb-2">Best Practices:</p>
                        <ul className="list-disc list-inside space-y-1 ml-4 mt-2">
                            <li>Always verify critical information from LLM outputs</li>
                            <li>Use RAG for factual, domain-specific applications</li>
                            <li>Implement citation systems to trace information sources</li>
                            <li>Fine-tune models on accurate, curated datasets</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default HallucinationLab;

import React, { useState, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { researchChat, clearResearchSession } from '../lib/api';
import { ResearchAgentResponse, PlanStep, ReflectionResult, ParallelToolResult } from '../types/research';
import ToolRegistryPanel from '../components/ToolRegistryPanel';
import RagPanel from '../components/RagPanel';

/**
 * ═══════════════════════════════════════════════════════════════════
 *  RESEARCH AGENT PAGE — The Showcase
 * ═══════════════════════════════════════════════════════════════════
 *
 *  Layout: Three columns on desktop:
 *    Left  → Chat input + execution trace
 *    Right → Tool Registry + RAG Knowledge Base
 *
 *  The trace visualization shows all three phases:
 *    📋 PLAN     → animated list of sub-tasks
 *    ⚡ EXECUTE  → parallel tool badges with timing
 *    🔍 REFLECT  → score ring gauge + reasoning
 */

const SUGGESTED_QUERIES = [
    { label: '🌍 Multi-Tool', text: 'What is the weather in London right now, and who are the top scorers in the Premier League?' },
    { label: '🧮 Calculate', text: 'If I invest $10,000 at 7% compound interest for 15 years, how much will I have?' },
    { label: '📚 RAG + Live', text: 'Based on my uploaded documents and live data, what can you tell me about AI agents?' },
    { label: '⚽ Sports', text: 'Compare the top scorers of Serie A and La Liga this season' },
];

// ─── Sub-components ───────────────────────────────────────────────

/** Score ring — circular gauge for the reflection score */
const ScoreRing: React.FC<{ score: number }> = ({ score }) => {
    const radius = 30;
    const circumference = 2 * Math.PI * radius;
    const progress = (score / 10) * circumference;
    const color = score >= 7 ? '#10b981' : score >= 4 ? '#f59e0b' : '#ef4444';

    return (
        <svg width="80" height="80" className="mx-auto">
            <circle cx="40" cy="40" r={radius} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="6" />
            <circle
                cx="40" cy="40" r={radius} fill="none" stroke={color} strokeWidth="6"
                strokeDasharray={circumference}
                strokeDashoffset={circumference - progress}
                strokeLinecap="round"
                transform="rotate(-90 40 40)"
                className="transition-all duration-1000"
            />
            <text x="40" y="40" textAnchor="middle" dominantBaseline="central" fill="white" fontSize="18" fontWeight="bold">
                {score}
            </text>
            <text x="40" y="54" textAnchor="middle" fill="rgba(255,255,255,0.4)" fontSize="9">/10</text>
        </svg>
    );
};

/** Plan phase visualization */
const PlanSection: React.FC<{ plan: PlanStep[] }> = ({ plan }) => (
    <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">
        <div className="flex items-center gap-2 mb-3">
            <span className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center text-xs">📋</span>
            <h4 className="text-sm font-semibold text-blue-300">Plan</h4>
            <span className="text-xs text-blue-300/50">{plan.length} steps</span>
        </div>
        <div className="space-y-2">
            {plan.map((step, i) => (
                <div key={i} className="flex items-start gap-2 animate-fadeIn" style={{ animationDelay: `${i * 150}ms` }}>
                    <span className="w-5 h-5 rounded-full bg-blue-500/20 text-blue-300 flex items-center justify-center text-xs flex-shrink-0 mt-0.5">
                        {step.id}
                    </span>
                    <div>
                        <p className="text-xs text-white/80">{step.task}</p>
                        <span className="text-xs bg-blue-500/20 text-blue-300 px-1.5 py-0.5 rounded mt-1 inline-block">
                            🔧 {step.tool}
                        </span>
                    </div>
                </div>
            ))}
        </div>
    </div>
);

/** Execute phase — parallel tool results */
const ExecuteSection: React.FC<{ results: ParallelToolResult[] }> = ({ results }) => (
    <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
        <div className="flex items-center gap-2 mb-3">
            <span className="w-6 h-6 rounded-full bg-amber-500/20 flex items-center justify-center text-xs">⚡</span>
            <h4 className="text-sm font-semibold text-amber-300">Execute</h4>
            <span className="text-xs bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded-full">parallel</span>
        </div>
        <div className="space-y-2">
            {results.map((r, i) => (
                <div key={i} className={`rounded-lg border p-3 ${
                    r.error ? 'border-red-500/20 bg-red-500/5' : 'border-white/10 bg-white/5'
                }`}>
                    <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${r.error ? 'bg-red-400' : 'bg-emerald-400'} animate-pulse`} />
                            <span className="text-xs font-semibold text-white/80">{r.toolName}</span>
                        </div>
                        <span className="text-xs text-white/30">{r.durationMs}ms</span>
                    </div>
                    {r.error ? (
                        <p className="text-xs text-red-300">{r.error}</p>
                    ) : (
                        <pre className="text-xs text-white/50 overflow-x-auto max-h-24 overflow-y-auto">
                            {JSON.stringify(r.result, null, 2)}
                        </pre>
                    )}
                </div>
            ))}
        </div>
    </div>
);

/** Reflect phase — score + reasoning */
const ReflectSection: React.FC<{ reflection: ReflectionResult }> = ({ reflection }) => (
    <div className={`rounded-xl border p-4 ${
        reflection.isComplete ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-amber-500/20 bg-amber-500/5'
    }`}>
        <div className="flex items-center gap-2 mb-3">
            <span className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center text-xs">🔍</span>
            <h4 className="text-sm font-semibold text-emerald-300">Reflect</h4>
        </div>
        <ScoreRing score={reflection.score} />
        <p className="text-xs text-white/60 mt-3 leading-relaxed">{reflection.reasoning}</p>
        {reflection.suggestions && (
            <p className="text-xs text-amber-300/60 mt-2 italic">{reflection.suggestions}</p>
        )}
    </div>
);

// ─── Main Page Component ──────────────────────────────────────────

const ResearchAgent: React.FC = () => {
    const [sessionId] = useState(() => uuidv4());
    const [message, setMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [response, setResponse] = useState<ResearchAgentResponse | null>(null);
    const [chatHistory, setChatHistory] = useState<{ user: string; response: ResearchAgentResponse }[]>([]);
    const inputRef = useRef<HTMLTextAreaElement>(null);

    const handleSend = async () => {
        if (!message.trim() || isLoading) return;
        const userMsg = message.trim();
        setMessage('');
        setIsLoading(true);
        setError(null);
        setResponse(null);

        try {
            const res = await researchChat(userMsg, sessionId);
            const data: ResearchAgentResponse = res.data;
            setResponse(data);
            setChatHistory(prev => [...prev, { user: userMsg, response: data }]);
        } catch (err: any) {
            setError(err?.response?.data?.error ?? 'Failed to reach the research agent. Is Ollama running?');
        } finally {
            setIsLoading(false);
        }
    };

    const handleClear = async () => {
        await clearResearchSession(sessionId);
        setResponse(null);
        setChatHistory([]);
        setError(null);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-4 lg:p-8">
            <div className="max-w-7xl mx-auto">

                {/* Header */}
                <div className="mb-8">
                    <div className="flex items-center gap-3 mb-2">
                        <span className="text-3xl">🔬</span>
                        <h1 className="text-3xl font-bold text-white">Research Agent</h1>
                        <span className="text-xs bg-gradient-to-r from-indigo-500/30 to-purple-500/30 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded-full font-semibold">
                            Plan → Execute → Reflect
                        </span>
                    </div>
                    <p className="text-white/60 ml-12">
                        Ask a complex question. The agent plans sub-tasks, runs tools in parallel, then self-reflects on the answer quality.
                    </p>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

                    {/* Left: Chat + Trace (takes 2 columns) */}
                    <div className="xl:col-span-2 space-y-4">

                        {/* Suggested queries */}
                        <div className="flex flex-wrap gap-2">
                            {SUGGESTED_QUERIES.map((q, i) => (
                                <button
                                    key={i}
                                    onClick={() => { setMessage(q.text); inputRef.current?.focus(); }}
                                    className="text-xs px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-white/60 hover:bg-white/10 hover:text-white/80 transition-all"
                                >
                                    {q.label}
                                </button>
                            ))}
                        </div>

                        {/* Input box */}
                        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                            <textarea
                                ref={inputRef}
                                value={message}
                                onChange={e => setMessage(e.target.value)}
                                onKeyDown={handleKeyDown}
                                placeholder="Ask a complex question that needs multiple tools..."
                                rows={3}
                                className="w-full bg-transparent text-white placeholder-white/30 text-sm resize-none outline-none"
                            />
                            <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/10">
                                <p className="text-xs text-white/30">Press Enter to send · Shift+Enter for new line</p>
                                <div className="flex gap-2">
                                    <button
                                        onClick={handleClear}
                                        className="px-3 py-1.5 text-xs rounded-lg border border-white/10 text-white/50 hover:text-white/70 hover:bg-white/5 transition-all"
                                    >
                                        Clear Session
                                    </button>
                                    <button
                                        onClick={handleSend}
                                        disabled={isLoading || !message.trim()}
                                        className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                                    >
                                        {isLoading ? '🔬 Researching...' : 'Research →'}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Error */}
                        {error && (
                            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4">
                                <p className="text-sm text-red-300">⚠️ {error}</p>
                            </div>
                        )}

                        {/* Loading skeleton */}
                        {isLoading && (
                            <div className="space-y-3">
                                <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">
                                    <div className="flex items-center gap-2 mb-3">
                                        <span className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center text-xs animate-pulse">📋</span>
                                        <h4 className="text-sm font-semibold text-blue-300">Planning...</h4>
                                    </div>
                                    <div className="space-y-2">
                                        <div className="h-4 bg-white/5 rounded animate-pulse w-3/4" />
                                        <div className="h-4 bg-white/5 rounded animate-pulse w-1/2" />
                                    </div>
                                </div>
                                <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
                                    <div className="flex items-center gap-2">
                                        <span className="w-6 h-6 rounded-full bg-amber-500/20 flex items-center justify-center text-xs animate-pulse">⚡</span>
                                        <h4 className="text-sm font-semibold text-amber-300">Executing tools in parallel...</h4>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Results */}
                        {response && !isLoading && (
                            <div className="space-y-4">
                                {/* Phase panels */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                    <PlanSection plan={response.plan} />
                                    <ExecuteSection results={response.toolResults} />
                                    <ReflectSection reflection={response.reflection} />
                                </div>

                                {/* Final Answer */}
                                <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5">
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="flex items-center gap-2">
                                            <span className="text-lg">✨</span>
                                            <h3 className="text-sm font-semibold text-emerald-300">Final Answer</h3>
                                        </div>
                                        <div className="flex items-center gap-2 text-xs text-white/30">
                                            <span>⏱ {(response.totalDurationMs / 1000).toFixed(1)}s</span>
                                            {response.retryCount > 0 && (
                                                <span className="bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded">
                                                    {response.retryCount} retry
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <p className="text-sm text-white/80 leading-relaxed whitespace-pre-wrap">{response.finalAnswer}</p>
                                </div>

                                {/* How it works */}
                                <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
                                    <h2 className="text-base font-semibold text-white mb-4">⚡ How the Research Agent Works</h2>
                                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                                        {[
                                            { step: '1', icon: '📋', title: 'Plan', desc: 'LLM decomposes query into sub-tasks' },
                                            { step: '2', icon: '⚡', title: 'Execute', desc: 'All tools run in parallel' },
                                            { step: '3', icon: '🧩', title: 'Synthesize', desc: 'LLM combines all results' },
                                            { step: '4', icon: '🔍', title: 'Reflect', desc: 'LLM scores its own answer' },
                                            { step: '5', icon: '🔄', title: 'Retry', desc: 'Replans if score < 7/10' },
                                        ].map(item => (
                                            <div key={item.step} className="rounded-xl bg-white/5 border border-white/10 p-3 text-center">
                                                <div className="text-2xl mb-2">{item.icon}</div>
                                                <p className="text-xs font-semibold text-white/80 mb-1">{item.title}</p>
                                                <p className="text-xs text-white/40">{item.desc}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* History */}
                        {chatHistory.length > 1 && (
                            <div>
                                <h2 className="text-sm font-semibold text-white/50 mb-3 uppercase tracking-wide">Previous Queries</h2>
                                <div className="space-y-2">
                                    {chatHistory.slice(0, -1).map((turn, i) => (
                                        <div key={i} className="rounded-xl border border-white/10 bg-white/5 p-4">
                                            <p className="text-xs text-indigo-400 font-semibold mb-1">👤 You</p>
                                            <p className="text-sm text-white/70 mb-2">{turn.user}</p>
                                            <p className="text-xs text-emerald-400 font-semibold mb-1">🔬 Agent</p>
                                            <p className="text-sm text-white/70">{turn.response.finalAnswer}</p>
                                            <div className="flex gap-2 mt-2">
                                                <span className="text-xs text-white/20">Score: {turn.response.reflection.score}/10</span>
                                                <span className="text-xs text-white/20">⏱ {(turn.response.totalDurationMs / 1000).toFixed(1)}s</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Right sidebar */}
                    <div className="space-y-4">
                        <ToolRegistryPanel />
                        <RagPanel />

                        {/* Session info */}
                        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                            <p className="text-xs font-semibold text-white/40 mb-2">Session</p>
                            <p className="text-xs font-mono text-white/30 break-all">{sessionId}</p>
                            {response && (
                                <div className="mt-2 space-y-1">
                                    <p className="text-xs text-white/40">
                                        📊 {response.plan.length} planned steps · {response.toolResults.length} tools executed
                                    </p>
                                    <p className="text-xs text-white/40">
                                        🔍 Reflection score: {response.reflection.score}/10
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Fade-in animation */}
            <style>{`
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(8px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fadeIn {
                    animation: fadeIn 0.3s ease-out forwards;
                    opacity: 0;
                }
            `}</style>
        </div>
    );
};

export default ResearchAgent;

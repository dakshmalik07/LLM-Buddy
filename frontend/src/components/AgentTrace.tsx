import React from 'react';
import { AgentTraceStep } from '../types/agent';

interface AgentTraceProps {
    steps: AgentTraceStep[];
    isLoading?: boolean;
}

const stepConfig = {
    thinking: { label: 'LLM Thinking', color: 'from-purple-500/20 to-purple-500/5', border: 'border-purple-500/40', icon: '🧠', badge: 'bg-purple-500/20 text-purple-300' },
    toolCall: { label: 'Tool Call', color: 'from-blue-500/20 to-blue-500/5', border: 'border-blue-500/40', icon: '⚙️', badge: 'bg-blue-500/20 text-blue-300' },
    toolResult: { label: 'Tool Result', color: 'from-emerald-500/20 to-emerald-500/5', border: 'border-emerald-500/40', icon: '📊', badge: 'bg-emerald-500/20 text-emerald-300' },
    answer: { label: 'Final Answer', color: 'from-amber-500/20 to-amber-500/5', border: 'border-amber-500/40', icon: '✨', badge: 'bg-amber-500/20 text-amber-300' },
};

const AgentTrace: React.FC<AgentTraceProps> = ({ steps, isLoading }) => {
    if (isLoading) {
        return (
            <div className="space-y-3">
                {['LLM Thinking...', 'Selecting tool...', 'Executing...'].map((label, i) => (
                    <div key={i} className="rounded-xl border border-white/10 bg-white/5 p-4 animate-pulse">
                        <div className="flex items-center gap-2 mb-2">
                            <div className="w-6 h-6 bg-white/20 rounded-full" />
                            <div className="h-4 w-32 bg-white/20 rounded" />
                        </div>
                        <p className="text-sm text-white/40">{label}</p>
                    </div>
                ))}
            </div>
        );
    }

    if (steps.length === 0) return null;

    return (
        <div className="space-y-3">
            {steps.map((step, i) => {
                const cfg = stepConfig[step.type as keyof typeof stepConfig];

                return (
                    <div
                        key={i}
                        className={`rounded-xl border ${cfg.border} bg-gradient-to-br ${cfg.color} p-4 transition-all duration-300`}
                        style={{ animationDelay: `${i * 100}ms` }}
                    >
                        {/* Header */}
                        <div className="flex items-center gap-2 mb-3">
                            <span className="text-lg">{cfg.icon}</span>
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${cfg.badge}`}>
                                Step {i + 1}: {cfg.label}
                            </span>
                            {step.type === 'toolCall' && (
                                <span className="text-xs font-mono bg-white/10 text-white/60 px-2 py-0.5 rounded">
                                    {step.toolName}
                                </span>
                            )}
                            {step.type === 'toolResult' && step.error && (
                                <span className="text-xs bg-red-500/20 text-red-300 px-2 py-0.5 rounded-full">error</span>
                            )}
                        </div>

                        {/* Content */}
                        {step.type === 'thinking' && (
                            <p className="text-sm text-white/80 leading-relaxed font-mono whitespace-pre-wrap">{step.content}</p>
                        )}

                        {step.type === 'toolCall' && (
                            <pre className="text-xs text-blue-200 bg-black/30 rounded-lg p-3 overflow-auto">
                                {JSON.stringify({ tool: step.toolName, args: step.args }, null, 2)}
                            </pre>
                        )}

                        {step.type === 'toolResult' && (
                            <pre className={`text-xs ${step.error ? 'text-red-300' : 'text-emerald-200'} bg-black/30 rounded-lg p-3 overflow-auto`}>
                                {step.error ? step.error : JSON.stringify(step.result, null, 2)}
                            </pre>
                        )}

                        {step.type === 'answer' && (
                            <p className="text-sm text-white/90 leading-relaxed">{step.content}</p>
                        )}
                    </div>
                );
            })}
        </div>
    );
};

export default AgentTrace;

import React from 'react';
import { AgentMessage } from '../types/agent';

interface MemoryPanelProps {
    messages: AgentMessage[];
    contextSize: number;
    maxContextSize: number;
    contextUtilization: number;
}

const MemoryPanel: React.FC<MemoryPanelProps> = ({
    messages,
    contextSize,
    maxContextSize,
    contextUtilization,
}) => {
    const isTruncated = messages.length > 0 && contextUtilization > 90;
    const barColor =
        contextUtilization > 85 ? 'bg-red-500' :
            contextUtilization > 60 ? 'bg-amber-500' :
                'bg-emerald-500';

    return (
        <div className="rounded-2xl border border-white/10 bg-white/5 overflow-hidden">
            <div className="px-4 py-3 border-b border-white/10 bg-black/20 flex items-center justify-between">
                <div>
                    <h3 className="text-sm font-semibold text-white/70">🧠 Memory Panel</h3>
                    <p className="text-xs text-white/40 mt-0.5">Session context window usage</p>
                </div>
                {isTruncated && (
                    <span className="text-xs bg-red-500/20 text-red-300 border border-red-500/30 px-2 py-0.5 rounded-full animate-pulse">
                        ⚠️ Truncating
                    </span>
                )}
            </div>

            <div className="p-4 space-y-4">
                {/* Context bar */}
                <div>
                    <div className="flex justify-between text-xs text-white/50 mb-1.5">
                        <span>Context Usage</span>
                        <span>{contextSize.toLocaleString()} / {maxContextSize.toLocaleString()} tokens</span>
                    </div>
                    <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                        <div
                            className={`h-full ${barColor} rounded-full transition-all duration-500`}
                            style={{ width: `${Math.min(100, contextUtilization)}%` }}
                        />
                    </div>
                    <p className="text-xs text-white/40 mt-1">{Math.round(contextUtilization)}% utilization</p>
                </div>

                {/* Message history */}
                <div>
                    <p className="text-xs font-medium text-white/50 mb-2">
                        Conversation History ({messages.length} messages)
                    </p>
                    {messages.length === 0 ? (
                        <p className="text-xs text-white/30 italic">No messages yet. Start a conversation!</p>
                    ) : (
                        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                            {messages.map((msg, i) => (
                                <div key={i} className={`text-xs p-2 rounded-lg ${msg.role === 'user'
                                        ? 'bg-indigo-500/15 border border-indigo-500/20'
                                        : 'bg-white/5 border border-white/10'
                                    }`}>
                                    <span className={`font-semibold mr-1 ${msg.role === 'user' ? 'text-indigo-300' : 'text-emerald-300'}`}>
                                        {msg.role === 'user' ? '👤 You' : '🤖 Agent'}:
                                    </span>
                                    <span className="text-white/70 line-clamp-2">{msg.content}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Education note */}
                <div className="p-3 rounded-lg bg-purple-500/10 border border-purple-500/20">
                    <p className="text-xs text-purple-300">
                        💡 <strong>Short-term memory</strong> is stored per-session in server RAM.
                        When context fills up, older messages are dropped — just like ChatGPT forgetting long conversations.
                        Production systems use Redis or vector stores to persist memory.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default MemoryPanel;

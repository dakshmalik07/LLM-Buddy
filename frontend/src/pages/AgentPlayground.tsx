import React, { useState, useEffect, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { agentChat, getAgentTools, clearAgentSession } from '../lib/api';
import AgentTrace from '../components/AgentTrace';
import ToolSchemaViewer from '../components/ToolSchemaViewer';
import MemoryPanel from '../components/MemoryPanel';
import { AgentChatResponse, AgentMessage, ToolSchema } from '../types/agent';

const SUGGESTED_QUERIES = [
    { label: '🧮 Math', text: 'What is 15% of 2500, and then add compound interest at 8% for 5 years?' },
    { label: '🌤️ Weather', text: 'What is the current weather in Tokyo?' },
    { label: '⚽ Football', text: 'Who are the top scorers in the Premier League this season?' },
    { label: '🔀 Multi-step', text: 'If it costs $85 per day and I stay for 7 days, what is the total cost?' },
];

const AgentPlayground: React.FC = () => {
    const [sessionId] = useState(() => uuidv4());
    const [message, setMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [tools, setTools] = useState<ToolSchema[]>([]);
    const [activeTraceSteps, setActiveTraceSteps] = useState<any[]>([]);
    const [activeToolName, setActiveToolName] = useState<string | undefined>();
    const [chatHistory, setChatHistory] = useState<{ user: string; response: AgentChatResponse }[]>([]);
    const [memory, setMemory] = useState<{ messages: AgentMessage[]; contextSize: number; maxContextSize: number; contextUtilization: number }>({
        messages: [], contextSize: 0, maxContextSize: 3000, contextUtilization: 0,
    });
    const inputRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        getAgentTools().then(d => setTools(d.data.tools)).catch(() => { });
    }, []);

    const handleSend = async () => {
        if (!message.trim() || isLoading) return;
        const userMsg = message.trim();
        setMessage('');
        setIsLoading(true);
        setError(null);
        setActiveTraceSteps([]);
        setActiveToolName(undefined);

        try {
            const res = await agentChat(userMsg, sessionId);
            const data: AgentChatResponse = res.data;

            // Find the tool that was called (if any)
            const toolCallStep = data.steps.find(s => s.type === 'toolCall');
            if (toolCallStep && 'toolName' in toolCallStep) {
                setActiveToolName(toolCallStep.toolName);
            }

            setActiveTraceSteps(data.steps);
            setChatHistory(prev => [...prev, { user: userMsg, response: data }]);
            setMemory({
                messages: data.conversationHistory,
                contextSize: data.contextSize,
                maxContextSize: data.maxContextSize,
                contextUtilization: data.contextUtilization,
            });
        } catch (err: any) {
            setError(err?.response?.data?.error ?? 'Failed to reach the agent. Is Ollama running?');
        } finally {
            setIsLoading(false);
        }
    };

    const handleClearSession = async () => {
        await clearAgentSession(sessionId);
        setActiveTraceSteps([]);
        setChatHistory([]);
        setActiveToolName(undefined);
        setMemory({ messages: [], contextSize: 0, maxContextSize: 3000, contextUtilization: 0 });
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
                        <span className="text-3xl">🤖</span>
                        <h1 className="text-3xl font-bold text-white">Agent Playground</h1>
                        <span className="text-xs bg-indigo-500/30 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded-full font-semibold">Phase 2</span>
                    </div>
                    <p className="text-white/60 ml-12">Watch an LLM agent reason, select tools, execute them, and form a final answer — step by step.</p>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

                    {/* Left: Chat + Trace */}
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
                                placeholder="Ask anything — weather, math, football stats..."
                                rows={3}
                                className="w-full bg-transparent text-white placeholder-white/30 text-sm resize-none outline-none"
                            />
                            <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/10">
                                <p className="text-xs text-white/30">Press Enter to send · Shift+Enter for new line</p>
                                <div className="flex gap-2">
                                    <button
                                        onClick={handleClearSession}
                                        className="px-3 py-1.5 text-xs rounded-lg border border-white/10 text-white/50 hover:text-white/70 hover:bg-white/5 transition-all"
                                    >
                                        Clear Session
                                    </button>
                                    <button
                                        onClick={handleSend}
                                        disabled={isLoading || !message.trim()}
                                        className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                                    >
                                        {isLoading ? 'Thinking...' : 'Send →'}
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

                        {/* Trace Steps */}
                        {(isLoading || activeTraceSteps.length > 0) && (
                            <div>
                                <h2 className="text-sm font-semibold text-white/50 mb-3 uppercase tracking-wide">Agent Execution Trace</h2>
                                <AgentTrace steps={activeTraceSteps} isLoading={isLoading} />
                            </div>
                        )}

                        {/* Chat history (collapsed earlier turns) */}
                        {chatHistory.length > 1 && (
                            <div>
                                <h2 className="text-sm font-semibold text-white/50 mb-3 uppercase tracking-wide">Conversation History</h2>
                                <div className="space-y-2">
                                    {chatHistory.slice(0, -1).map((turn, i) => (
                                        <div key={i} className="rounded-xl border border-white/10 bg-white/5 p-4">
                                            <p className="text-xs text-indigo-400 font-semibold mb-1">👤 You</p>
                                            <p className="text-sm text-white/70 mb-2">{turn.user}</p>
                                            <p className="text-xs text-emerald-400 font-semibold mb-1">🤖 Agent</p>
                                            <p className="text-sm text-white/70">{turn.response.finalAnswer}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* How it works */}
                        <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
                            <h2 className="text-base font-semibold text-white mb-4">⚡ How Agents Work</h2>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                {[
                                    { step: '1', icon: '🧠', title: 'LLM Reasons', desc: 'Model reads your query + all tool schemas' },
                                    { step: '2', icon: '⚙️', title: 'Picks a Tool', desc: 'Outputs TOOL_CALL: {...} if a tool is needed' },
                                    { step: '3', icon: '📡', title: 'Tool Executes', desc: 'Backend runs the real API/calculation' },
                                    { step: '4', icon: '✨', title: 'Final Answer', desc: 'LLM synthesizes result into natural language' },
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

                    {/* Right sidebar */}
                    <div className="space-y-4">
                        <ToolSchemaViewer tools={tools} activeToolName={activeToolName} />
                        <MemoryPanel
                            messages={memory.messages}
                            contextSize={memory.contextSize}
                            maxContextSize={memory.maxContextSize}
                            contextUtilization={memory.contextUtilization}
                        />

                        {/* Session info */}
                        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                            <p className="text-xs font-semibold text-white/40 mb-2">Session ID</p>
                            <p className="text-xs font-mono text-white/30 break-all">{sessionId}</p>
                            {activeTraceSteps.length > 0 && (
                                <p className="text-xs text-white/40 mt-2">
                                    📊 {activeTraceSteps.length} steps in last trace
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AgentPlayground;

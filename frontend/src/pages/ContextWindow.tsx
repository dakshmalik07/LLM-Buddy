import React, { useState } from 'react';
import { sendContextMessage } from '../lib/api';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

interface Message {
    role: 'user' | 'assistant';
    content: string;
    timestamp: string;
}

const ContextWindow: React.FC = () => {
    const [message, setMessage] = useState('');
    const [sessionId] = useState(() => `session-${Date.now()}`);
    const [messages, setMessages] = useState<Message[]>([]);
    const [contextInfo, setContextInfo] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSend = async () => {
        if (!message.trim()) return;

        const userMessage = message;
        setMessage('');
        setLoading(true);
        setError('');

        // Add user message optimistically
        const tempUserMsg: Message = {
            role: 'user',
            content: userMessage,
            timestamp: new Date().toISOString(),
        };
        setMessages(prev => [...prev, tempUserMsg]);

        try {
            const response = await sendContextMessage(userMessage, sessionId);
            const data = response.data;

            // Update with full conversation history from server
            setMessages(data.conversationHistory);
            setContextInfo({
                contextSize: data.contextSize,
                maxContextSize: data.maxContextSize,
                contextUtilization: data.contextUtilization,
            });
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to send message');
            // Remove optimistic message on error
            setMessages(prev => prev.slice(0, -1));
        } finally {
            setLoading(false);
        }
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    return (
        <div className="container mx-auto px-4 py-8">
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-4xl font-bold mb-4 gradient-text">💬 Context Window Demo</h1>
                <p className="text-white/70 text-lg">
                    See how LLMs manage conversation history and why context window limits matter.
                </p>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
                {/* Chat Interface */}
                <div className="lg:col-span-2 space-y-4">
                    {/* Context Utilization Bar */}
                    {contextInfo && (
                        <div className="card">
                            <div className="flex justify-between items-center mb-2">
                                <span className="text-sm font-medium">Context Window Usage</span>
                                <span className="text-sm text-white/70">
                                    {contextInfo.contextSize} / {contextInfo.maxContextSize} tokens ({contextInfo.contextUtilization.toFixed(1)}%)
                                </span>
                            </div>
                            <div className="w-full bg-white/10 rounded-full h-3 overflow-hidden">
                                <div
                                    className={`h-full rounded-full transition-all duration-500 ${contextInfo.contextUtilization > 80
                                            ? 'bg-red-500'
                                            : contextInfo.contextUtilization > 50
                                                ? 'bg-yellow-500'
                                                : 'bg-green-500'
                                        }`}
                                    style={{ width: `${Math.min(contextInfo.contextUtilization, 100)}%` }}
                                ></div>
                            </div>
                            {contextInfo.contextUtilization > 80 && (
                                <p className="text-xs text-red-400 mt-2">
                                    ⚠️ Context window is almost full. Older messages may be truncated soon.
                                </p>
                            )}
                        </div>
                    )}

                    {/* Messages */}
                    <div className="card min-h-[500px] max-h-[500px] overflow-y-auto flex flex-col gap-4">
                        {messages.length === 0 && (
                            <div className="flex-1 flex items-center justify-center text-white/50">
                                <div className="text-center">
                                    <svg className="w-16 h-16 mx-auto mb-4 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                                    </svg>
                                    <p>Start a conversation to see context management in action</p>
                                </div>
                            </div>
                        )}

                        {messages.map((msg, index) => (
                            <div
                                key={index}
                                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}
                            >
                                <div
                                    className={`max-w-[80%] rounded-lg px-4 py-3 ${msg.role === 'user'
                                            ? 'bg-blue-500/80 text-white'
                                            : 'bg-white/10 text-white/90'
                                        }`}
                                >
                                    <p className="text-sm font-medium mb-1 opacity-70">
                                        {msg.role === 'user' ? 'You' : 'Assistant'}
                                    </p>
                                    <p className="whitespace-pre-wrap">{msg.content}</p>
                                </div>
                            </div>
                        ))}

                        {loading && (
                            <div className="flex justify-start">
                                <div className="bg-white/10 rounded-lg px-4 py-3">
                                    <LoadingSpinner size="sm" />
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Input */}
                    <div className="card">
                        {error && <ErrorMessage message={error} />}
                        <div className="flex gap-3">
                            <input
                                type="text"
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                onKeyPress={handleKeyPress}
                                className="input-field flex-1"
                                placeholder="Type your message... (Press Enter to send)"
                                disabled={loading}
                            />
                            <button
                                onClick={handleSend}
                                disabled={loading || !message.trim()}
                                className="btn-primary px-6"
                            >
                                Send
                            </button>
                        </div>
                    </div>
                </div>

                {/* Educational Sidebar */}
                <div className="space-y-6">
                    <div className="card bg-green-500/10 border-green-500/30">
                        <h3 className="text-lg font-semibold mb-3">📚 What's Happening?</h3>
                        <div className="space-y-2 text-sm text-white/80">
                            <p>
                                Every message you send consumes tokens from the context window. When the limit is reached,
                                older messages are removed.
                            </p>
                            <p className="font-semibold text-white mt-3">Try this:</p>
                            <ul className="list-disc list-inside space-y-1 ml-2">
                                <li>Have a long conversation (10+ exchanges)</li>
                                <li>Watch the context bar fill up</li>
                                <li>Ask about something from early in the chat</li>
                                <li>See if the model "remembers"</li>
                            </ul>
                        </div>
                    </div>

                    <div className="card bg-purple-500/10 border-purple-500/30">
                        <h3 className="text-lg font-semibold mb-3">🔍 Industry Solution</h3>
                        <div className="space-y-2 text-sm text-white/80">
                            <p className="font-semibold text-white">Vector Databases</p>
                            <p>
                                Companies use vector databases (like Pinecone, Weaviate, Chroma) to store conversation history
                                and retrieve relevant context dynamically.
                            </p>
                            <p className="mt-2">
                                This allows "infinite" memory by fetching only the most relevant past messages,
                                rather than sending all history.
                            </p>
                        </div>
                    </div>

                    <div className="card bg-blue-500/10 border-blue-500/30">
                        <h3 className="text-lg font-semibold mb-3">💡 Context Limits</h3>
                        <div className="space-y-2 text-sm text-white/80">
                            <p className="font-semibold text-white">Model Limits:</p>
                            <ul className="list-disc list-inside space-y-1 ml-2">
                                <li>GPT-3.5: 4K - 16K tokens</li>
                                <li>GPT-4: 8K - 128K tokens</li>
                                <li>Claude 3: 200K tokens</li>
                                <li>Llama 2: 2K - 4K tokens</li>
                            </ul>
                            <p className="mt-3 text-xs text-white/60">
                                *This demo uses a simplified 2K token limit for educational purposes
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Educational Content */}
            <div className="card mt-8 bg-indigo-500/10 border-indigo-500/30">
                <h3 className="text-xl font-semibold mb-3">Why Context Windows Matter</h3>
                <div className="space-y-3 text-white/80">
                    <p>
                        The context window is the maximum amount of text (in tokens) that an LLM can process at once.
                        This includes both the prompt and the generated response.
                    </p>
                    <div className="grid md:grid-cols-2 gap-4 mt-4">
                        <div className="p-4 bg-white/5 rounded-lg">
                            <p className="font-semibold text-white mb-2">Challenges:</p>
                            <ul className="list-disc list-inside space-y-1 text-sm ml-2">
                                <li>Limited conversation history</li>
                                <li>Model "forgets" early messages</li>
                                <li>Can't process very long documents</li>
                                <li>Cost increases with context size</li>
                            </ul>
                        </div>
                        <div className="p-4 bg-white/5 rounded-lg">
                            <p className="font-semibold text-white mb-2">Solutions:</p>
                            <ul className="list-disc list-inside space-y-1 text-sm ml-2">
                                <li>Vector databases for long-term memory</li>
                                <li>Summarization of old context</li>
                                <li>Semantic search for relevance</li>
                                <li>Hybrid retrieval strategies</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ContextWindow;

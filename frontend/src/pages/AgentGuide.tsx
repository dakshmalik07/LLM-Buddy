import React from 'react';

const sections = [
    {
        icon: '🤖',
        title: 'What Are AI Agents?',
        color: 'from-indigo-500/20 to-indigo-500/5 border-indigo-500/30',
        content: `An AI agent is a system where an LLM doesn't just answer questions — it takes actions. The model can decide to call external tools, retrieve data, run code, or chain multiple steps together to solve a complex task.

Think of it this way: a regular LLM is like a very knowledgeable consultant. An AI agent is that same consultant, but now they also have a phone to call APIs, a calculator to run math, and a browser to look things up.`,
        companies: ['AutoGPT', 'LangChain Agents', 'OpenAI Assistants', 'Anthropic Claude Tools'],
    },
    {
        icon: '⚙️',
        title: 'Function Calling / Tool Use',
        color: 'from-blue-500/20 to-blue-500/5 border-blue-500/30',
        content: `Function calling (also called tool use) is how agents interact with the real world. The LLM is given a list of available tools with JSON schemas describing their inputs. When the model decides to use a tool, it outputs structured JSON instead of plain text.

The backend parses this JSON, calls the actual function/API, and feeds the result back to the LLM. The model then uses that data to compose a final, grounded answer — no hallucinations about real-time data.`,
        code: `// Tool schema sent to the LLM:
{
  "name": "weather",
  "description": "Get current weather for a city",
  "parameters": {
    "type": "object",
    "properties": {
      "city": { "type": "string" }
    },
    "required": ["city"]
  }
}

// LLM output when it decides to use the tool:
TOOL_CALL: {"tool": "weather", "args": {"city": "Tokyo"}}`,
    },
    {
        icon: '🔀',
        title: 'Tool Orchestration',
        color: 'from-purple-500/20 to-purple-500/5 border-purple-500/30',
        content: `In production, agents don't just call one tool — they orchestrate multiple tools in sequence. A research agent might: search the web, summarize results, query a database, run a calculation, and format the final output.

This orchestration is managed by an "agent loop" — a while loop that keeps asking the LLM what to do next until it produces a final answer. The loop in this project: LLM → parse output → call tool → feed result back → repeat (max 5 times).`,
        companies: ['LangGraph', 'CrewAI', 'AutoGen', 'Haystack Pipelines'],
    },
    {
        icon: '🧠',
        title: 'Memory Systems',
        color: 'from-emerald-500/20 to-emerald-500/5 border-emerald-500/30',
        content: `Agents need memory to be useful across multiple turns. There are several types:

• Short-term memory: The current conversation context (what we implement here — stored in RAM per session)
• Long-term memory: Persisted across sessions in a database or vector store
• Episodic memory: Summaries of past interactions
• Semantic memory: Domain knowledge stored as embeddings

When the context window fills up, older messages get dropped — this is the truncation behavior you see in the Memory Panel.`,
        companies: ['Mem0', 'Zep', 'LangChain Memory', 'Redis for session storage'],
    },
    {
        icon: '🏭',
        title: 'Production Architecture',
        color: 'from-amber-500/20 to-amber-500/5 border-amber-500/30',
        content: `Real-world AI agent systems are complex distributed systems. Key architectural patterns:

• Tool registry: A central catalog of all available tools with versioning
• Rate limiting: Protect external APIs from overuse
• Observability: Log every step of the agent trace for debugging
• Human-in-the-loop: Pause for human approval on high-risk actions
• Streaming: Send tokens to the client as they generate for better UX`,
        companies: ['Langfuse', 'Phoenix (Arize)', 'OpenTelemetry for AI', 'Weights & Biases'],
    },
];

const AgentGuide: React.FC = () => {
    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 py-12 px-4">
            <div className="max-w-4xl mx-auto">

                {/* Header */}
                <div className="text-center mb-12">
                    <h1 className="text-4xl font-bold text-white mb-4">🤖 AI Agent Engineering Guide</h1>
                    <p className="text-white/60 text-lg max-w-2xl mx-auto">
                        Everything a backend developer needs to understand to build production-grade AI agents.
                    </p>
                    <div className="flex justify-center gap-3 mt-6 flex-wrap">
                        {['Function Calling', 'Tool Orchestration', 'Memory Systems', 'Agentic Loops'].map(tag => (
                            <span key={tag} className="text-xs bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-3 py-1 rounded-full">
                                {tag}
                            </span>
                        ))}
                    </div>
                </div>

                {/* Concept sections */}
                <div className="space-y-8">
                    {sections.map((section, i) => (
                        <div key={i} className={`rounded-2xl border bg-gradient-to-br ${section.color} p-6`}>
                            <div className="flex items-center gap-3 mb-4">
                                <span className="text-3xl">{section.icon}</span>
                                <h2 className="text-xl font-bold text-white">{section.title}</h2>
                            </div>
                            <p className="text-white/70 leading-relaxed whitespace-pre-line mb-4">{section.content}</p>

                            {section.code && (
                                <pre className="text-xs text-emerald-300 bg-black/40 rounded-xl p-4 overflow-auto mb-4 leading-relaxed">
                                    {section.code}
                                </pre>
                            )}

                            {section.companies && (
                                <div>
                                    <p className="text-xs text-white/40 mb-2 uppercase tracking-wide font-semibold">Real-world examples</p>
                                    <div className="flex flex-wrap gap-2">
                                        {section.companies.map(c => (
                                            <span key={c} className="text-xs bg-white/10 text-white/60 border border-white/10 px-2.5 py-1 rounded-lg">
                                                {c}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                {/* Learning path */}
                <div className="mt-10 rounded-2xl border border-white/10 bg-white/5 p-6">
                    <h2 className="text-lg font-bold text-white mb-4">📍 Your AI Agent Learning Path</h2>
                    <div className="space-y-3">
                        {[
                            { step: '✅', label: 'Understood LLM basics (Temperature, Hallucination, Tokens)', done: true },
                            { step: '✅', label: 'Learned context windows and prompt sensitivity', done: true },
                            { step: '🎯', label: 'Explored agent tool calling (you are here)', done: false },
                            { step: '⬜', label: 'Learn RAG and vector databases (Pinecone, Weaviate)', done: false },
                            { step: '⬜', label: 'Build multi-agent systems (CrewAI, LangGraph)', done: false },
                            { step: '⬜', label: 'Deploy to production with observability (Langfuse)', done: false },
                        ].map((item, i) => (
                            <div key={i} className={`flex items-center gap-3 p-3 rounded-xl ${item.done ? 'bg-emerald-500/10' : i === 2 ? 'bg-indigo-500/15 border border-indigo-500/20' : 'bg-white/5'}`}>
                                <span className="text-lg">{item.step}</span>
                                <p className={`text-sm ${item.done ? 'text-emerald-300' : i === 2 ? 'text-indigo-300 font-semibold' : 'text-white/50'}`}>
                                    {item.label}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AgentGuide;

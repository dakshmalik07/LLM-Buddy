import React from 'react';
import { ToolSchema } from '../types/agent';

interface ToolSchemaViewerProps {
    tools: ToolSchema[];
    activeToolName?: string;
}

const TOOL_ICONS: Record<string, string> = {
    calculator: '🧮',
    weather: '🌤️',
    football: '⚽',
};

const ToolSchemaViewer: React.FC<ToolSchemaViewerProps> = ({ tools, activeToolName }) => {
    const [selectedTool, setSelectedTool] = React.useState<string>(tools[0]?.name ?? '');
    const tool = tools.find(t => t.name === selectedTool);

    React.useEffect(() => {
        if (activeToolName) setSelectedTool(activeToolName);
    }, [activeToolName]);

    return (
        <div className="rounded-2xl border border-white/10 bg-white/5 overflow-hidden">
            <div className="px-4 py-3 border-b border-white/10 bg-black/20">
                <h3 className="text-sm font-semibold text-white/70">🔧 Tool Schemas</h3>
                <p className="text-xs text-white/40 mt-0.5">Structured JSON schemas sent to the LLM as part of its system prompt</p>
            </div>

            {/* Tool tabs */}
            <div className="flex border-b border-white/10">
                {tools.map(t => (
                    <button
                        key={t.name}
                        onClick={() => setSelectedTool(t.name)}
                        className={`flex-1 py-2 text-xs font-medium transition-all ${selectedTool === t.name
                                ? 'bg-indigo-500/20 text-indigo-300 border-b-2 border-indigo-400'
                                : 'text-white/50 hover:text-white/70 hover:bg-white/5'
                            }`}
                    >
                        {TOOL_ICONS[t.name] ?? '🔧'} {t.name}
                    </button>
                ))}
            </div>

            {/* Schema display */}
            {tool && (
                <div className="p-4">
                    <p className="text-xs text-white/60 mb-3 italic">"{tool.description}"</p>
                    <pre className="text-xs text-cyan-300 bg-black/40 rounded-lg p-3 overflow-auto leading-relaxed">
                        {JSON.stringify(tool.parameters, null, 2)}
                    </pre>
                    <div className="mt-3 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                        <p className="text-xs text-emerald-300">
                            💡 <strong>Why schemas?</strong> By giving the LLM a precise JSON structure, the model knows exactly
                            what format to use when calling a tool. This drastically reduces hallucinated arguments and
                            improves reliability — the same principle behind OpenAI's function calling.
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ToolSchemaViewer;

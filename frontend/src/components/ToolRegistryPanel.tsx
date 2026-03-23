import React, { useState, useEffect } from 'react';
import { ToolInfo } from '../types/research';
import { getResearchTools, toggleResearchTool } from '../lib/api';

/**
 * ToolRegistryPanel — Shows all registered tools with toggle switches.
 *
 * Each tool has:
 *   - Name + description
 *   - An enable/disable toggle
 *   - When disabled, the LLM can't see or call the tool
 */

const ToolRegistryPanel: React.FC = () => {
    const [tools, setTools] = useState<ToolInfo[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchTools = async () => {
        try {
            const res = await getResearchTools();
            setTools(res.data.tools);
        } catch {
            // silent fail
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchTools(); }, []);

    const handleToggle = async (name: string, currentEnabled: boolean) => {
        try {
            await toggleResearchTool(name, !currentEnabled);
            setTools(prev => prev.map(t =>
                t.name === name ? { ...t, enabled: !currentEnabled } : t
            ));
        } catch {
            // silent fail
        }
    };

    const enabledCount = tools.filter(t => t.enabled).length;

    return (
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-white/80">🔧 Tool Registry</h3>
                <span className="text-xs bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full">
                    {enabledCount}/{tools.length} active
                </span>
            </div>

            {loading ? (
                <p className="text-xs text-white/40">Loading tools...</p>
            ) : (
                <div className="space-y-2">
                    {tools.map(tool => (
                        <div key={tool.name} className={`rounded-xl border p-3 transition-all duration-200 ${
                            tool.enabled
                                ? 'border-white/10 bg-white/5'
                                : 'border-white/5 bg-white/[0.02] opacity-60'
                        }`}>
                            <div className="flex items-center justify-between mb-1">
                                <span className="text-sm font-semibold text-white/90">{tool.name}</span>
                                <button
                                    onClick={() => handleToggle(tool.name, tool.enabled)}
                                    className={`relative w-10 h-5 rounded-full transition-all duration-200 ${
                                        tool.enabled ? 'bg-emerald-500' : 'bg-white/20'
                                    }`}
                                >
                                    <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all duration-200 ${
                                        tool.enabled ? 'left-5' : 'left-0.5'
                                    }`} />
                                </button>
                            </div>
                            <p className="text-xs text-white/40 leading-relaxed">{tool.description}</p>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default ToolRegistryPanel;

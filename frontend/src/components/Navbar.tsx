import React from 'react';
import { Link, useLocation } from 'react-router-dom';

const Navbar: React.FC = () => {
    const location = useLocation();

    const isActive = (path: string) => location.pathname === path;

    const navItems = [
        { path: '/', label: 'Home' },
        { path: '/temperature', label: 'Temperature' },
        { path: '/hallucination', label: 'Hallucination' },
        { path: '/context', label: 'Context' },
        { path: '/prompt-sensitivity', label: 'Prompts' },
        { path: '/tokens', label: 'Tokens' },
        { path: '/learning-guide', label: 'Guide' },
    ];

    const agentNavItems = [
        { path: '/agent', label: '🤖 Agent Lab' },
        { path: '/research', label: '🔬 Research Agent' },
        { path: '/agent-guide', label: 'Agent Guide' },
    ];

    return (
        <nav className="glass sticky top-0 z-50 border-b border-white/10">
            <div className="container mx-auto px-4">
                <div className="flex items-center justify-between h-16">
                    <Link to="/" className="flex items-center gap-2 group">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                            <span className="text-white font-bold">AI</span>
                        </div>
                        <span className="font-bold text-lg gradient-text">LLM Fundamentals</span>
                    </Link>

                    <div className="hidden md:flex items-center gap-1">
                        {navItems.map((item) => (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={`px-4 py-2 rounded-lg transition-all duration-200 ${isActive(item.path)
                                    ? 'bg-white/20 text-white font-semibold'
                                    : 'text-white/70 hover:text-white hover:bg-white/10'
                                    }`}
                            >
                                {item.label}
                            </Link>
                        ))}
                        <div className="w-px h-5 bg-white/20 mx-1" />
                        {agentNavItems.map((item) => (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={`px-3 py-1.5 rounded-lg text-sm transition-all duration-200 ${isActive(item.path)
                                    ? 'bg-indigo-500/40 text-indigo-200 font-semibold'
                                    : 'text-indigo-300/80 hover:text-indigo-200 hover:bg-indigo-500/20'
                                    }`}
                            >
                                {item.label}
                            </Link>
                        ))}
                    </div>

                    {/* Mobile menu button */}
                    <div className="md:hidden">
                        <button className="p-2 rounded-lg hover:bg-white/10">
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                        </button>
                    </div>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;

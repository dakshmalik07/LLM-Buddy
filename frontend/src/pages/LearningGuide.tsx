import React from 'react';

const LearningGuide: React.FC = () => {
    return (
        <div className="container mx-auto px-4 py-8 max-w-5xl">
            {/* Header */}
            <div className="mb-12 text-center">
                <h1 className="text-5xl font-bold mb-4 gradient-text">📚 Learning Guide</h1>
                <p className="text-white/70 text-xl">
                    A comprehensive guide to LLM fundamentals and their role in modern AI engineering
                </p>
            </div>

            {/* Introduction */}
            <div className="card mb-8">
                <h2 className="text-3xl font-bold mb-4">Introduction to LLMs</h2>
                <p className="text-white/80 leading-relaxed mb-4">
                    Large Language Models (LLMs) are deep learning models trained on vast amounts of text data to understand
                    and generate human-like text. They power applications like ChatGPT, GitHub Copilot, and Google Gemini.
                </p>
                <p className="text-white/80 leading-relaxed">
                    Understanding how LLMs work is crucial for building modern AI applications. This guide covers the core
                    concepts every AI engineer should know.
                </p>
            </div>

            {/* Core Concepts */}
            <div className="space-y-6">
                {/* Temperature */}
                <div className="card bg-orange-500/10 border-orange-500/30">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center text-2xl">
                            🌡️
                        </div>
                        <h3 className="text-2xl font-bold">Temperature</h3>
                    </div>
                    <div className="space-y-3 text-white/80">
                        <p className="font-semibold text-white">What it is:</p>
                        <p>A parameter (0-2) controlling randomness in model outputs. Lower = deterministic, higher = creative.</p>

                        <p className="font-semibold text-white mt-4">Why it matters:</p>
                        <p>Different tasks require different creativity levels. Code generation needs low temperature (precise),
                            while creative writing benefits from higher temperature (diverse).</p>

                        <p className="font-semibold text-white mt-4">Industry use:</p>
                        <p>OpenAI's API lets developers set temperature. GitHub Copilot uses low temperature for code,
                            ChatGPT uses medium for conversation. Understanding this helps you build better AI products.</p>
                    </div>
                </div>

                {/* Hallucination */}
                <div className="card bg-yellow-500/10 border-yellow-500/30">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-yellow-500 to-orange-600 flex items-center justify-center text-2xl">
                            ⚠️
                        </div>
                        <h3 className="text-2xl font-bold">Hallucination & RAG</h3>
                    </div>
                    <div className="space-y-3 text-white/80">
                        <p className="font-semibold text-white">What it is:</p>
                        <p>When LLMs generate plausible but false information. Occurs because models predict patterns, not retrieve facts.</p>

                        <p className="font-semibold text-white mt-4">Why it matters:</p>
                        <p>Critical for reliability in production. You can't blindly trust LLM outputs for factual information.</p>

                        <p className="font-semibold text-white mt-4">Solution - RAG (Retrieval-Augmented Generation):</p>
                        <p>Retrieve relevant facts from a knowledge base before generation. This "grounds" the model in real data.</p>

                        <p className="font-semibold text-white mt-4">Industry use:</p>
                        <p>Perplexity AI, Bing Chat, and ChatGPT's web browsing all use RAG. It's essential for building
                            trustworthy AI applications. Vector databases (Pinecone, Weaviate) are key infrastructure for RAG.</p>
                    </div>
                </div>

                {/* Context Window */}
                <div className="card bg-green-500/10 border-green-500/30">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-green-500 to-teal-600 flex items-center justify-center text-2xl">
                            💬
                        </div>
                        <h3 className="text-2xl font-bold">Context Window</h3>
                    </div>
                    <div className="space-y-3 text-white/80">
                        <p className="font-semibold text-white">What it is:</p>
                        <p>The maximum amount of text (in tokens) an LLM can process at once, including both input and output.</p>

                        <p className="font-semibold text-white mt-4">Why it matters:</p>
                        <p>Limits conversation length and document size. Models "forget" information beyond this limit.</p>

                        <p className="font-semibold text-white mt-4">Solution - Vector Databases:</p>
                        <p>Store conversation history in vector DBs, retrieve only relevant context. This creates "infinite memory".</p>

                        <p className="font-semibold text-white mt-4">Industry use:</p>
                        <p>Claude 3 (200K), GPT-4 Turbo (128K), Gemini 1.5 (1M) compete on context size. Larger = more capable
                            but more expensive. Production systems use semantic search to manage context efficiently.</p>
                    </div>
                </div>

                {/* Prompt Engineering */}
                <div className="card bg-blue-500/10 border-blue-500/30">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-2xl">
                            ✏️
                        </div>
                        <h3 className="text-2xl font-bold">Prompt Engineering</h3>
                    </div>
                    <div className="space-y-3 text-white/80">
                        <p className="font-semibold text-white">What it is:</p>
                        <p>The art and science of crafting effective prompts to get desired outputs from LLMs.</p>

                        <p className="font-semibold text-white mt-4">Why it matters:</p>
                        <p>Small prompt changes can dramatically affect output quality. Good prompting is the difference
                            between a great AI product and a mediocre one.</p>

                        <p className="font-semibold text-white mt-4">Key techniques:</p>
                        <ul className="list-disc list-inside space-y-1 ml-4">
                            <li>Clear instructions with role and context</li>
                            <li>Few-shot learning (providing examples)</li>
                            <li>Chain-of-thought (asking to think step-by-step)</li>
                            <li>System prompts for consistent behavior</li>
                        </ul>

                        <p className="font-semibold text-white mt-4">Industry use:</p>
                        <p>Companies hire "Prompt Engineers" making $200K+. Every AI product's quality depends on prompt
                            design. This is a critical skill for AI product development.</p>
                    </div>
                </div>

                {/* Tokens */}
                <div className="card bg-pink-500/10 border-pink-500/30">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center text-2xl">
                            🔢
                        </div>
                        <h3 className="text-2xl font-bold">Tokens & Cost</h3>
                    </div>
                    <div className="space-y-3 text-white/80">
                        <p className="font-semibold text-white">What it is:</p>
                        <p>The basic unit LLMs process. Not quite words or characters - more like "chunks" of text.</p>

                        <p className="font-semibold text-white mt-4">Why it matters:</p>
                        <ul className="list-disc list-inside space-y-1 ml-4">
                            <li><strong>Cost:</strong> APIs charge per token. More tokens = higher bill.</li>
                            <li><strong>Speed:</strong> Generation speed measured in tokens/second.</li>
                            <li><strong>Limits:</strong> Context windows measured in tokens.</li>
                        </ul>

                        <p className="font-semibold text-white mt-4">Industry use:</p>
                        <p>Production AI apps monitor token usage closely. Optimizing prompts can cut costs by 50%+.
                            Companies cache results, batch requests, and choose models based on token efficiency.</p>
                    </div>
                </div>
            </div>

            {/* AI Agents */}
            <div className="card mt-8 bg-gradient-to-r from-purple-500/20 to-pink-500/20 border-purple-500/30">
                <h2 className="text-3xl font-bold mb-4">🤖 Connection to AI Agents</h2>
                <div className="space-y-4 text-white/80">
                    <p className="text-lg">
                        Understanding these fundamentals is the foundation for building AI agents - autonomous systems that
                        can plan, reason, and take actions.
                    </p>

                    <div className="grid md:grid-cols-2 gap-4 mt-6">
                        <div className="p-4 bg-white/5 rounded-lg">
                            <p className="font-semibold text-white mb-2">Why Agents Need This:</p>
                            <ul className="list-disc list-inside space-y-1 text-sm ml-2">
                                <li>Temperature affects decision consistency</li>
                                <li>RAG provides agents with real-world knowledge</li>
                                <li>Context management enables multi-step reasoning</li>
                                <li>Prompt engineering guides agent behavior</li>
                                <li>Token efficiency makes agents cost-effective</li>
                            </ul>
                        </div>
                        <div className="p-4 bg-white/5 rounded-lg">
                            <p className="font-semibold text-white mb-2">Next Steps:</p>
                            <ul className="list-disc list-inside space-y-1 text-sm ml-2">
                                <li>Learn LangChain or LlamaIndex</li>
                                <li>Explore function calling / tool use</li>
                                <li>Study ReAct and other agent frameworks</li>
                                <li>Build with vector databases</li>
                                <li>Practice prompt engineering</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>

            {/* Industry Relevance */}
            <div className="card mt-8">
                <h2 className="text-3xl font-bold mb-4">🏢 Industry Relevance</h2>
                <div className="space-y-4 text-white/80">
                    <p>These concepts aren't just theoretical - they're what AI companies use daily:</p>

                    <div className="grid md:grid-cols-3 gap-4 mt-6">
                        <div className="p-4 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-lg">
                            <p className="font-semibold text-white mb-2">OpenAI</p>
                            <p className="text-sm">Uses temperature control, RAG for GPT-4, and sophisticated prompt engineering
                                in ChatGPT and API products.</p>
                        </div>
                        <div className="p-4 bg-gradient-to-br from-green-500/20 to-teal-500/20 rounded-lg">
                            <p className="font-semibold text-white mb-2">Anthropic</p>
                            <p className="text-sm">Claude's 200K context window and constitutional AI rely heavily on these
                                fundamentals for safety and capability.</p>
                        </div>
                        <div className="p-4 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-lg">
                            <p className="font-semibold text-white mb-2">Perplexity</p>
                            <p className="text-sm">Built entire product on RAG architecture, combining web search with LLMs
                                for accurate, cited responses.</p>
                        </div>
                    </div>

                    <p className="mt-6 p-4 bg-white/5 rounded-lg">
                        <strong>Bottom Line:</strong> Mastering these fundamentals is your path from backend developer to
                        AI engineer. Every production AI system uses these concepts. Understanding them deeply allows you to
                        build better, faster, and more cost-effective AI products.
                    </p>
                </div>
            </div>

            {/* Resources */}
            <div className="card mt-8">
                <h2 className="text-3xl font-bold mb-4">📖 Further Learning</h2>
                <div className="space-y-3 text-white/80">
                    <div className="p-4 bg-white/5 rounded-lg">
                        <p className="font-semibold text-white mb-2">Recommended Resources:</p>
                        <ul className="list-disc list-inside space-y-1 text-sm ml-4">
                            <li>OpenAI's API Documentation & Best Practices</li>
                            <li>Anthropic's Claude documentation and prompt engineering guide</li>
                            <li>LangChain documentation for building LLM applications</li>
                            <li>Papers: "Attention is All You Need", "Chain-of-Thought Prompting"</li>
                            <li>DeepLearning.AI courses on LLMs and prompt engineering</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LearningGuide;

import React from 'react';
import FeatureCard from '../components/FeatureCard';

const Home: React.FC = () => {
    return (
        <div className="container mx-auto px-4 py-12">
            {/* Hero Section */}
            <div className="text-center mb-16 animate-fade-in">
                <h1 className="text-5xl md:text-6xl font-bold mb-6">
                    <span className="gradient-text">Master LLM Fundamentals</span>
                </h1>
                <p className="text-xl text-white/80 max-w-3xl mx-auto leading-relaxed">
                    Learn how Large Language Models work through interactive experiments and real-world demonstrations.
                    Build the foundational knowledge you need for AI engineering.
                </p>
            </div>

            {/* Features Grid */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
                <FeatureCard
                    title="Temperature Playground"
                    description="Experiment with temperature settings and see how they affect creativity vs. determinism in model outputs."
                    icon={
                        <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                        </svg>
                    }
                    to="/temperature"
                    gradient="from-orange-500 to-red-600"
                />

                <FeatureCard
                    title="Hallucination Lab"
                    description="Discover why LLMs hallucinate and learn how techniques like RAG help ground responses in facts."
                    icon={
                        <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                    }
                    to="/hallucination"
                    gradient="from-yellow-500 to-orange-600"
                />

                <FeatureCard
                    title="Context Window Demo"
                    description="See how conversation history is managed and why context limits matter for building chat applications."
                    icon={
                        <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                        </svg>
                    }
                    to="/context"
                    gradient="from-green-500 to-teal-600"
                />

                <FeatureCard
                    title="Prompt Sensitivity"
                    description="Test how small changes in prompts can dramatically affect outputs and learn best practices."
                    icon={
                        <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                    }
                    to="/prompt-sensitivity"
                    gradient="from-blue-500 to-purple-600"
                />

                <FeatureCard
                    title="Token Visualization"
                    description="Understand tokens, estimate costs, and see how they impact latency and pricing in real applications."
                    icon={
                        <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                        </svg>
                    }
                    to="/tokens"
                    gradient="from-pink-500 to-rose-600"
                />

                <FeatureCard
                    title="Learning Guide"
                    description="Comprehensive guide explaining each concept, industry use cases, and how they connect to AI agents."
                    icon={
                        <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                        </svg>
                    }
                    to="/learning-guide"
                    gradient="from-indigo-500 to-blue-600"
                />
            </div>

            {/* Info Section */}
            <div className="card max-w-4xl mx-auto text-center">
                <h2 className="text-2xl font-bold mb-4 text-white">Why This Matters</h2>
                <p className="text-white/80 leading-relaxed">
                    Understanding these fundamentals is crucial for building production AI applications. Companies like OpenAI, Anthropic,
                    and Google use these exact principles to build their products. This platform gives you hands-on experience with the
                    core concepts that power modern AI systems.
                </p>
            </div>
        </div>
    );
};

export default Home;

import React from 'react';
import { Link } from 'react-router-dom';

interface FeatureCardProps {
    title: string;
    description: string;
    icon: React.ReactNode;
    to: string;
    gradient: string;
}

const FeatureCard: React.FC<FeatureCardProps> = ({ title, description, icon, to, gradient }) => {
    return (
        <Link to={to} className="block group">
            <div className="card h-full relative overflow-hidden">
                {/* Gradient overlay on hover */}
                <div className={`absolute inset-0 bg-gradient-to-br ${gradient} opacity-0 group-hover:opacity-20 transition-opacity duration-300`}></div>

                <div className="relative z-10">
                    <div className="flex items-center gap-4 mb-4">
                        <div className={`p-3 rounded-lg bg-gradient-to-br ${gradient}`}>
                            {icon}
                        </div>
                        <h3 className="text-xl font-bold text-white">{title}</h3>
                    </div>
                    <p className="text-white/70 leading-relaxed">{description}</p>

                    <div className="mt-4 flex items-center gap-2 text-blue-400 font-medium group-hover:gap-3 transition-all">
                        Explore
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                    </div>
                </div>
            </div>
        </Link>
    );
};

export default FeatureCard;

import React from 'react';

interface LoadingSpinnerProps {
    size?: 'sm' | 'md' | 'lg';
    message?: string;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ size = 'md', message }) => {
    const sizeClasses = {
        sm: 'w-6 h-6',
        md: 'w-10 h-10',
        lg: 'w-16 h-16',
    };

    return (
        <div className="flex flex-col items-center justify-center p-8">
            <div className={`${sizeClasses[size]} border-4 border-white/20 border-t-blue-500 rounded-full animate-spin`}></div>
            {message && (
                <p className="mt-4 text-white/70 text-sm animate-pulse">{message}</p>
            )}
        </div>
    );
};

export default LoadingSpinner;

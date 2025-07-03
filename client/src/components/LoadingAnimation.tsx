import React, { useState, useEffect } from 'react';

interface LoadingAnimationProps {
    phases: string[];
    totalDuration: number;
    textColor?: string;
}

export function LoadingAnimation({ phases, totalDuration, textColor = "text-blue-600" }: LoadingAnimationProps) {
    const [currentPhase, setCurrentPhase] = useState(0);
    const [dots, setDots] = useState('');

    useEffect(() => {
        const phaseInterval = totalDuration / phases.length;
        
        const phaseTimer = setInterval(() => {
            setCurrentPhase(prev => (prev + 1) % phases.length);
        }, phaseInterval);

        const dotTimer = setInterval(() => {
            setDots(prev => {
                if (prev.length >= 3) return '';
                return prev + '.';
            });
        }, 500);

        return () => {
            clearInterval(phaseTimer);
            clearInterval(dotTimer);
        };
    }, [phases.length, totalDuration]);

    return (
        <div className="flex items-center justify-center py-4">
            <div className="text-center">
                <div className="w-8 h-8 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-2"></div>
                <div className={`text-sm font-medium ${textColor}`}>
                    {phases[currentPhase]}{dots}
                </div>
            </div>
        </div>
    );
}
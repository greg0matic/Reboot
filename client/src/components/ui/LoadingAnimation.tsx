
import React, { useState, useEffect } from 'react';

interface LoadingAnimationProps {
  phases: string[];
  totalDuration?: number;
  className?: string;
  textColor?: string;
}

export function LoadingAnimation({ 
  phases, 
  totalDuration = 8000, 
  className = "",
  textColor = "text-blue-600"
}: LoadingAnimationProps) {
  const [currentPhase, setCurrentPhase] = useState(0);

  useEffect(() => {
    if (phases.length === 0) return;

    const phaseTimers: NodeJS.Timeout[] = [];
    const phaseDuration = totalDuration / phases.length;

    // Set up phase transitions
    phases.forEach((_, index) => {
      if (index < phases.length - 1) {
        const timer = setTimeout(() => {
          setCurrentPhase(index + 1);
        }, phaseDuration * (index + 1));
        phaseTimers.push(timer);
      }
    });

    // Reset to first phase when unmounting
    return () => {
      phaseTimers.forEach(timer => clearTimeout(timer));
      setCurrentPhase(0);
    };
  }, [phases, totalDuration]);

  if (phases.length === 0) return null;

  return (
    <div className={`${textColor} mb-1 py-2 relative overflow-hidden ${className}`}>
      <div className="flex items-center">
        <span className="mr-2">{phases[currentPhase]}</span>
        <div className="flex space-x-1">
          <div 
            className={`w-1 h-1 ${textColor.replace('text-', 'bg-')} rounded-full animate-pulse`}
            style={{
              animationDelay: '0ms',
              animationDuration: '800ms'
            }}
          />
          <div 
            className={`w-1 h-1 ${textColor.replace('text-', 'bg-')} rounded-full animate-pulse`}
            style={{
              animationDelay: '200ms',
              animationDuration: '800ms'
            }}
          />
          <div 
            className={`w-1 h-1 ${textColor.replace('text-', 'bg-')} rounded-full animate-pulse`}
            style={{
              animationDelay: '400ms',
              animationDuration: '800ms'
            }}
          />
        </div>
      </div>
      {/* Traveling dots animation */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
        <div 
          className={`w-1 h-1 ${textColor.replace('text-', 'bg-').replace('-600', '-400')} rounded-full absolute top-1/2 transform -translate-y-1/2`}
          style={{
            animation: 'travelDots 2.4s ease-in-out infinite',
            animationDelay: '0ms'
          }}
        />
        <div 
          className={`w-1 h-1 ${textColor.replace('text-', 'bg-').replace('-600', '-400')} rounded-full absolute top-1/2 transform -translate-y-1/2`}
          style={{
            animation: 'travelDots 2.4s ease-in-out infinite',
            animationDelay: '400ms'
          }}
        />
        <div 
          className={`w-1 h-1 ${textColor.replace('text-', 'bg-').replace('-600', '-400')} rounded-full absolute top-1/2 transform -translate-y-1/2`}
          style={{
            animation: 'travelDots 2.4s ease-in-out infinite',
            animationDelay: '800ms'
          }}
        />
      </div>
    </div>
  );
}

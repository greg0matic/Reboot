
import React from 'react';

interface ScalingArrowProps {
  value: number; // The change value to display
  maxHeight?: number; // Maximum height of arrow in pixels
  minHeight?: number; // Minimum height of arrow in pixels
  direction?: 'up' | 'down'; // Direction of arrow
  color?: string; // Color of arrow
}

export const ScalingArrow: React.FC<ScalingArrowProps> = ({
  value,
  maxHeight = 100,
  minHeight = 20,
  direction = 'up',
  color = '#000000'
}) => {
  // Calculate height based on value, keeping within min/max bounds
  const height = Math.max(minHeight, Math.min(Math.abs(value) * 10, maxHeight));
  
  return (
    <div 
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        transform: direction === 'down' ? 'rotate(180deg)' : undefined
      }}
    >
      {/* Arrow Head */}
      <div
        style={{
          width: 0,
          height: 0,
          borderLeft: '10px solid transparent',
          borderRight: '10px solid transparent',
          borderBottom: `10px solid ${color}`,
        }}
      />
      {/* Arrow Body */}
      <div
        style={{
          width: '2px',
          height: `${height}px`,
          backgroundColor: color,
          transition: 'height 0.3s ease-in-out'
        }}
      />
    </div>
  );
};

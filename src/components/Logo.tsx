import React from 'react';
import nexoraLogo from '../assets/nexora-one-logo.png';

interface LogoProps {
  className?: string;
  size?: number;
  animated?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ className = '', size = 120, animated = false }) => {
  return (
    <div
      className={`relative flex items-center justify-center select-none rounded-2xl overflow-hidden shadow-lg shadow-brand-blue/25 border border-brand-cyan/30 bg-[#06152F] ${animated ? 'animate-glow-pulse' : ''} ${className}`}
      style={{ width: size, height: size }}
    >
      <img
        src={nexoraLogo}
        alt="Nexora One Logo"
        className="w-full h-full object-cover"
        draggable={false}
      />
    </div>
  );
};

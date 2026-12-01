import React from 'react';

export const PublicSetuLogo: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="48" height="48" rx="8" fill="#172C62" />
      {/* Bridge Arch */}
      <path
        d="M8 31C11.5 21 17.5 16 24 16C30.5 16 36.5 21 40 31"
        stroke="#FFFFFF"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      {/* Bridge Deck */}
      <path d="M6 31H42" stroke="#F59E0B" strokeWidth="2.6" strokeLinecap="round" />
      {/* Suspension Cables */}
      <path d="M16 20V31M24 16V31M32 20V31" stroke="#93C5FD" strokeWidth="1.8" strokeLinecap="round" />
      {/* Twin Pillars */}
      <path d="M12 24V37M36 24V37" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
      {/* Water Channel */}
      <path
        d="M10 38C14 36.5 18 39.5 24 38C30 36.5 34 39.5 38 38"
        stroke="#38BDF8"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
};

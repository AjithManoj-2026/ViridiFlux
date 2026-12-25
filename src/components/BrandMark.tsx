import React from 'react';

interface BrandMarkProps {
  className?: string;
}

/**
 * Geometric ViridiFlux emblem combining a botanical leaf/droplet contour
 * with a calibrated thermal-flux channel line.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({ className = 'w-7 h-7' }) => {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M16 3C16 3 6.5 12.2 6.5 19.2C6.5 24.4467 10.7533 28.7 16 28.7C21.2467 28.7 25.5 24.4467 25.5 19.2C25.5 12.2 16 3 16 3Z"
        stroke="#1B5E3F"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M16 7.5V28.2"
        stroke="#1B5E3F"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M16 14.5L21 18.2"
        stroke="#2B5F82"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M16 19.5L11 22.8"
        stroke="#1B5E3F"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M16 10.8L12.3 13.5"
        stroke="#2B5F82"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
};

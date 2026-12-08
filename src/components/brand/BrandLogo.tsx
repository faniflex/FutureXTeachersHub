import React, { useState } from 'react';
import { cn } from '@/utils/cn';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: 'h-8 w-8 rounded-xl',
  md: 'h-9 w-9 rounded-xl',
  lg: 'h-12 w-12 rounded-2xl',
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  className,
}) => {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      className={cn(
        'relative flex shrink-0 items-center justify-center overflow-hidden bg-[#0066FF] shadow-[0_6px_18px_-4px_rgba(0,102,255,0.5)] ring-1 ring-white/25',
        SIZE_MAP[size],
        className,
      )}
    >
      {!imgError ? (
        <img
          src="/logo.png"
          alt="FutureX Teachers Hub logo"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <svg
          viewBox="0 0 100 100"
          aria-label="FutureX Teachers Hub logo"
          className="h-3/4 w-3/4 text-white"
          fill="currentColor"
        >
          <circle cx="50" cy="24" r="10" />
          <path d="M22 30h16l12 16 12-16h16L58 51a8 8 0 0 1-16 0L22 30z" />
          <path d="M42 57a8 8 0 0 1 16 0l20 23H62L50 64 38 80H22l20-23z" />
        </svg>
      )}
    </div>
  );
};

import { useId } from 'react';

interface LogoProps {
  size?: number;
  withText?: boolean;
  className?: string;
}

export default function Logo({ size = 34, withText = true, className }: LogoProps) {
  const id = useId().replace(/:/g, '');
  return (
    <span className={`logo ${className ?? ''}`} aria-label="Momentum">
      <svg
        className="logo-mark"
        width={size}
        height={size}
        viewBox="0 0 48 48"
        role="img"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id={`lg-${id}`} x1="6" y1="2" x2="42" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#8460c9" />
            <stop offset="0.55" stopColor="#6b46a8" />
            <stop offset="1" stopColor="#553487" />
          </linearGradient>
        </defs>
        <rect width="48" height="48" rx="15" fill={`url(#lg-${id})`} />
        <path
          d="M13 31.5V20.8c0-2.2 2.8-2.8 3.7-.8l4.2 9.7c.5 1.1 2 1.1 2.5 0l4.2-9.7c.9-2 3.7-1.4 3.7.8v10.7"
          fill="none"
          stroke="#ffffff"
          strokeWidth="3.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {withText && <span className="logo-word">Momentum</span>}
    </span>
  );
}

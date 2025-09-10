'use client';

import { useEffect, useRef } from 'react';

interface LoadingSpinnerProps {
  progress: number;
}

export default function LoadingSpinner({ progress }: LoadingSpinnerProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (svgRef.current) {
      svgRef.current.style.setProperty('--progress', (progress / 100).toString());
    }
  }, [progress]);

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 200 240"
      width="120"
      height="144"
      aria-label="PDF loading"
      role="img"
      style={{
        display: 'block',
      }}
    >
      <path
        d="M50 16 H120 L164 60 V212 Q164 224 152 224 H50 Q38 224 38 212 V28 Q38 16 50 16 Z M120 16 V60 H164 M58 168 H142 M58 190 H108"
        fill="none"
        stroke="currentColor"
        opacity="0.15"
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        id="doc-trace"
        pathLength="100"
        d="M50 16 H120 L164 60 V212 Q164 224 152 224 H50 Q38 224 38 212 V28 Q38 16 50 16 Z M120 16 V60 H164 M58 168 H142 M58 190 H108"
        fill="none"
        stroke="currentColor"
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{
          strokeDasharray: 'calc(100 * var(--progress)) 100',
          transition: 'stroke-dasharray 160ms linear',
        }}
      />
      <rect x="58" y="96" width="84" height="36" rx="10" fill="currentColor" opacity="0.1"/>
      <text x="100" y="120" textAnchor="middle" fontFamily="ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial"
            fontSize="18" fontWeight="700" fill="currentColor">PDF</text>
    </svg>
  );
}

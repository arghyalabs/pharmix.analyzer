import React from 'react';
import { motion } from 'motion/react';

interface BiomedicalMetricDialProps {
  value: number; // 0 to 1
  label: string;
  subLabel?: string;
  size?: number;
  strokeWidth?: number;
  color?: 'indigo' | 'emerald' | 'cyan' | 'amber' | 'rose';
}

const COLOR_MAP = {
  indigo: {
    stroke: 'stroke-indigo-500',
    glow: 'rgba(99, 102, 241, 0.35)',
    text: 'text-indigo-400',
    gradient: ['#6366f1', '#4f46e5'],
  },
  emerald: {
    stroke: 'stroke-emerald-500',
    glow: 'rgba(16, 185, 129, 0.35)',
    text: 'text-emerald-400',
    gradient: ['#10b981', '#059669'],
  },
  cyan: {
    stroke: 'stroke-cyan-500',
    glow: 'rgba(6, 182, 212, 0.35)',
    text: 'text-cyan-400',
    gradient: ['#06b6d4', '#0891b2'],
  },
  amber: {
    stroke: 'stroke-amber-500',
    glow: 'rgba(245, 158, 11, 0.35)',
    text: 'text-amber-400',
    gradient: ['#f59e0b', '#d97706'],
  },
  rose: {
    stroke: 'stroke-rose-500',
    glow: 'rgba(244, 63, 94, 0.35)',
    text: 'text-rose-400',
    gradient: ['#f43f5e', '#e11d48'],
  },
};

export default function BiomedicalMetricDial({
  value,
  label,
  subLabel,
  size = 120,
  strokeWidth = 10,
  color = 'indigo',
}: BiomedicalMetricDialProps) {
  const normalizedValue = Math.min(Math.max(value, 0), 1);
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - normalizedValue * circumference;

  const activeColor = COLOR_MAP[color];
  const uniqueId = `dial-grad-${color}-${label.replace(/\s+/g, '-').toLowerCase()}`;

  return (
    <div className="flex flex-col items-center justify-center text-center select-none">
      <div className="relative" style={{ width: size, height: size }}>
        {/* Glow Filters */}
        <svg className="absolute inset-0 w-full h-full transform -rotate-90">
          <defs>
            <linearGradient id={uniqueId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={activeColor.gradient[0]} />
              <stop offset="100%" stopColor={activeColor.gradient[1]} />
            </linearGradient>
            <filter id={`glow-${uniqueId}`} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Background Track Circle */}
          <circle
            className="stroke-[#0f1720]"
            strokeWidth={strokeWidth}
            fill="transparent"
            r={radius}
            cx={size / 2}
            cy={size / 2}
          />

          {/* Glowing Secondary Path under Arc */}
          <motion.circle
            stroke={`url(#${uniqueId})`}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
            strokeLinecap="round"
            fill="transparent"
            r={radius}
            cx={size / 2}
            cy={size / 2}
            filter={`url(#glow-${uniqueId})`}
            className="opacity-40"
          />

          {/* Primary Filled Arc */}
          <motion.circle
            stroke={`url(#${uniqueId})`}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1, ease: 'easeOut' }}
            strokeLinecap="round"
            fill="transparent"
            r={radius}
            cx={size / 2}
            cy={size / 2}
          />
        </svg>

        {/* Center Labels */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className={`text-3xl font-black tracking-tight ${activeColor.text}`}
          >
            {Math.round(normalizedValue * 100)}%
          </motion.span>
          {subLabel && (
            <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest mt-1">
              {subLabel}
            </span>
          )}
        </div>
      </div>

      {/* Label under Dial */}
      <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-4">
        {label}
      </h4>
    </div>
  );
}

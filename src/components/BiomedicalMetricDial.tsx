import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface BiomedicalMetricDialProps {
  value: number; // 0 to 1
  label: string;
  subLabel?: string;
  size?: number;
  strokeWidth?: number;
  color?: 'indigo' | 'emerald' | 'cyan' | 'amber' | 'rose';
  pValue?: number;
  zScore?: number;
  mci?: number;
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

function formatPValue(p: number | undefined): string {
  if (p === undefined || p === null) return 'N/A';
  if (p <= 0) return 'p < 10⁻¹⁰';
  if (p >= 0.05) return `p = ${p.toFixed(3)}`;
  if (p < 0.0001) {
    const exp = Math.floor(Math.log10(p));
    const base = p / Math.pow(10, exp);
    const supChars: Record<string, string> = {
      '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹'
    };
    const expStr = exp.toString().split('').map(c => supChars[c] || c).join('');
    return `p = ${base.toFixed(2)} × 10${expStr}`;
  }
  return `p = ${p.toFixed(4)}`;
}

export default function BiomedicalMetricDial({
  value,
  label,
  subLabel,
  size = 120,
  strokeWidth = 10,
  color = 'indigo',
  pValue,
  zScore,
  mci,
}: BiomedicalMetricDialProps) {
  const [isHovered, setIsHovered] = useState(false);
  const normalizedValue = Math.min(Math.max(value, 0), 1);
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - normalizedValue * circumference;

  const activeColor = COLOR_MAP[color];
  const uniqueId = `dial-grad-${color}-${label.replace(/\s+/g, '-').toLowerCase()}`;

  const renderOverlayContent = () => {
    const lbl = label.toLowerCase();
    if (lbl.includes('pathway')) {
      return (
        <div className="flex flex-col items-center justify-center p-1 select-none">
          <span className="text-[7.5px] font-black text-slate-500 uppercase tracking-widest mb-0.5">Fisher Exact</span>
          <span className="text-[10px] font-black text-indigo-400 leading-tight">
            {formatPValue(pValue)}
          </span>
          <span className="text-[7px] text-slate-400 font-bold uppercase mt-1">
            Overlap: {Math.round(value * 100)}%
          </span>
        </div>
      );
    } else if (lbl.includes('ppi') || lbl.includes('closeness') || lbl.includes('proximity')) {
      return (
        <div className="flex flex-col items-center justify-center p-1 select-none">
          <span className="text-[7.5px] font-black text-slate-500 uppercase tracking-widest mb-0.5">Guney PPI</span>
          <span className="text-[10px] font-black text-cyan-400 leading-tight">
            Z = {zScore !== undefined ? zScore.toFixed(2) : '0.00'}
          </span>
          <span className="text-[7.5px] text-slate-400 font-bold mt-0.5">
            {formatPValue(pValue)}
          </span>
        </div>
      );
    } else if (lbl.includes('mech') || lbl.includes('sign')) {
      return (
        <div className="flex flex-col items-center justify-center p-1 select-none">
          <span className="text-[7.5px] font-black text-slate-500 uppercase tracking-widest mb-0.5">Consistency</span>
          <span className="text-[10px] font-black text-emerald-400 leading-tight">
            MCI = {mci !== undefined ? `${(mci * 100).toFixed(0)}%` : '0%'}
          </span>
          <span className="text-[7px] text-slate-400 font-bold uppercase mt-0.5">
            Sign Align: {Math.round(value * 100)}%
          </span>
        </div>
      );
    } else if (lbl.includes('target')) {
      return (
        <div className="flex flex-col items-center justify-center p-1 select-none">
          <span className="text-[7.5px] font-black text-slate-500 uppercase tracking-widest mb-0.5">Target Overlap</span>
          <span className="text-[10px] font-black text-rose-400 leading-tight">
            {Math.round(value * 100)}%
          </span>
          <span className="text-[7px] text-slate-400 font-bold uppercase mt-0.5">
            Ontology Match
          </span>
        </div>
      );
    } else if (lbl.includes('disease') || lbl.includes('prox')) {
      return (
        <div className="flex flex-col items-center justify-center p-1 select-none">
          <span className="text-[7.5px] font-black text-slate-500 uppercase tracking-widest mb-0.5">Disease Prox</span>
          <span className="text-[10px] font-black text-amber-400 leading-tight">
            {Math.round(value * 100)}%
          </span>
          <span className="text-[7px] text-slate-400 font-bold uppercase mt-0.5">
            Trials & Papers
          </span>
        </div>
      );
    } else if (lbl.includes('lit') || lbl.includes('vector')) {
      return (
        <div className="flex flex-col items-center justify-center p-1 select-none">
          <span className="text-[7.5px] font-black text-slate-500 uppercase tracking-widest mb-0.5">BERT Cosine</span>
          <span className="text-[10px] font-black text-indigo-400 leading-tight">
            {value.toFixed(3)}
          </span>
          <span className="text-[7px] text-slate-400 font-bold uppercase mt-0.5">
            Semantic Sim
          </span>
        </div>
      );
    }
    return (
      <div className="flex flex-col items-center justify-center p-1 select-none">
        <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-0.5">{label}</span>
        <span className="text-[10px] font-black text-slate-200">{Math.round(value * 100)}%</span>
      </div>
    );
  };

  return (
    <div className="flex flex-col items-center justify-center text-center select-none">
      <div 
        className="relative cursor-help" 
        style={{ width: size, height: size }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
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
            className={`text-2xl font-black tracking-tight ${activeColor.text}`}
          >
            {Math.round(normalizedValue * 100)}%
          </motion.span>
          {subLabel && (
            <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest mt-0.5">
              {subLabel}
            </span>
          )}
        </div>

        {/* Scientific Glassmorphic Overlay on Hover */}
        <AnimatePresence>
          {isHovered && (
            <motion.div
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              transition={{ duration: 0.18, ease: 'easeInOut' }}
              className="absolute inset-0 rounded-full flex flex-col items-center justify-center bg-slate-950/95 border border-white/10 backdrop-blur-md text-center p-2 z-20"
            >
              {renderOverlayContent()}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Label under Dial */}
      <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-4">
        {label}
      </h4>
    </div>
  );
}

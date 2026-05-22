import React from 'react';
import { motion } from 'motion/react';

interface ScientificCardProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  type?: 'default' | 'target' | 'pathway' | 'disease' | 'contradiction' | 'warning';
  className?: string;
  headerAction?: React.ReactNode;
  glow?: boolean;
}

const TYPE_BORDER_MAP = {
  default: 'border-white/10 hover:border-white/20',
  target: 'border-emerald-500/20 hover:border-emerald-500/40',
  pathway: 'border-amber-500/20 hover:border-amber-500/40',
  disease: 'border-rose-500/20 hover:border-rose-500/40',
  contradiction: 'border-red-500/35 hover:border-red-500/55',
  warning: 'border-yellow-500/25 hover:border-yellow-500/45',
};

const TYPE_GLOW_MAP = {
  default: 'rgba(99, 102, 241, 0.02)',
  target: 'rgba(16, 185, 129, 0.03)',
  pathway: 'rgba(245, 158, 11, 0.03)',
  disease: 'rgba(244, 63, 94, 0.03)',
  contradiction: 'rgba(239, 68, 68, 0.05)',
  warning: 'rgba(234, 179, 8, 0.03)',
};

export default function ScientificCard({
  children,
  title,
  subtitle,
  type = 'default',
  className = '',
  headerAction,
  glow = true,
}: ScientificCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      whileHover={glow ? { y: -2, transition: { duration: 0.2 } } : undefined}
      className={`relative overflow-hidden rounded-2xl border bg-[#0b0d10]/70 backdrop-blur-md transition-colors ${TYPE_BORDER_MAP[type]} ${className}`}
      style={{
        boxShadow: glow 
          ? `0 10px 30px -15px rgba(0,0,0,0.5), inset 0 1px 0 0 rgba(255,255,255,0.05), 0 0 40px 0 ${TYPE_GLOW_MAP[type]}`
          : '0 10px 30px -15px rgba(0,0,0,0.5), inset 0 1px 0 0 rgba(255,255,255,0.05)'
      }}
    >
      {/* Decorative Top Glow Bar */}
      {glow && (
        <div 
          className={`absolute top-0 left-0 right-0 h-[1.5px] bg-gradient-to-r transition-opacity duration-300 opacity-60 group-hover:opacity-100 ${
            type === 'target' ? 'from-transparent via-emerald-500/60 to-transparent' :
            type === 'pathway' ? 'from-transparent via-amber-500/60 to-transparent' :
            type === 'disease' ? 'from-transparent via-rose-500/60 to-transparent' :
            type === 'contradiction' ? 'from-transparent via-red-500/80 to-transparent animate-pulse' :
            type === 'warning' ? 'from-transparent via-yellow-500/60 to-transparent' :
            'from-transparent via-indigo-500/40 to-transparent'
          }`} 
        />
      )}

      {/* Header */}
      {(title || subtitle || headerAction) && (
        <div className="flex items-center justify-between border-b border-white/5 px-6 py-4.5">
          <div className="flex-1 min-w-0">
            {title && (
              <h3 className="text-xs font-bold text-white tracking-tight uppercase">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="text-[10px] text-slate-500 font-semibold mt-1 tracking-normal truncate">
                {subtitle}
              </p>
            )}
          </div>
          {headerAction && <div className="ml-4 flex-shrink-0">{headerAction}</div>}
        </div>
      )}

      {/* Content Body */}
      <div className="p-6">{children}</div>
    </motion.div>
  );
}

/**
 * DataSourceBadge — Phase 3: Scientific Validation Badging
 * 
 * Premium glassmorphic badge component that visually distinguishes:
 *   🟢 Online Verified — sourced from live PubMed/ClinicalTrials APIs
 *   🔵 Offline Cached  — served from local FAISS/SQLite vector cache
 * 
 * Features animated glow, tooltip hover, and micro-interactions.
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldCheck, Database, HelpCircle } from 'lucide-react';
import { type DataSourceType, getDataSourceBadgeConfig } from '../services/syncService';

interface DataSourceBadgeProps {
  /** The data source classification for this result */
  source: DataSourceType;
  /** Optional compact mode — shows only icon + short label */
  compact?: boolean;
  /** Optional CSS class override */
  className?: string;
}

const ICON_MAP = {
  shield: ShieldCheck,
  database: Database,
  help: HelpCircle
};

export default function DataSourceBadge({ source, compact = false, className = '' }: DataSourceBadgeProps) {
  const [showTooltip, setShowTooltip] = useState(false);
  const config = getDataSourceBadgeConfig(source);
  const Icon = ICON_MAP[config.icon];

  return (
    <div className={`relative inline-flex ${className}`}>
      <motion.div
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.97 }}
        className={`
          inline-flex items-center gap-1.5 select-none cursor-default
          ${compact ? 'px-2 py-0.5' : 'px-2.5 py-1'}
          rounded-lg border backdrop-blur-sm
          ${config.bgClass} ${config.borderClass}
          transition-all duration-200
        `}
        style={{
          boxShadow: `0 0 12px 0 ${config.glowColor}`
        }}
      >
        {/* Animated glow dot */}
        <span className="relative flex-shrink-0">
          <span className={`
            block rounded-full
            ${source === 'online_verified' ? 'bg-emerald-400 w-1.5 h-1.5' : 
              source === 'offline_cached' ? 'bg-cyan-400 w-1.5 h-1.5' : 
              'bg-slate-400 w-1.5 h-1.5'}
          `} />
          <span className={`
            absolute inset-0 rounded-full animate-ping opacity-75
            ${source === 'online_verified' ? 'bg-emerald-400' : 
              source === 'offline_cached' ? 'bg-cyan-400' : 
              'bg-slate-400'}
          `} />
        </span>

        {/* Icon */}
        <Icon size={compact ? 10 : 12} className={`${config.colorClass} flex-shrink-0`} />

        {/* Label */}
        <span className={`
          font-black uppercase tracking-widest whitespace-nowrap
          ${config.colorClass}
          ${compact ? 'text-[7px]' : 'text-[8px]'}
        `}>
          {config.label}
        </span>
      </motion.div>

      {/* Tooltip */}
      <AnimatePresence>
        {showTooltip && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 pointer-events-none"
          >
            <div className="bg-[#0b0d10]/95 backdrop-blur-xl border border-white/10 rounded-xl px-4 py-3 shadow-2xl max-w-[260px]">
              <div className="flex items-center gap-2 mb-1.5">
                <Icon size={13} className={config.colorClass} />
                <span className={`text-[10px] font-black uppercase tracking-widest ${config.colorClass}`}>
                  {config.label}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-semibold leading-relaxed">
                {config.description}
              </p>

              {/* Tooltip arrow */}
              <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-px">
                <div className="w-2 h-2 bg-[#0b0d10]/95 border-r border-b border-white/10 rotate-45" />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

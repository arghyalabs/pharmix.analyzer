/**
 * SyncStatusIndicator — Phase 3: Scientific Validation Badging
 * 
 * Premium glassmorphic dashboard header widget showing:
 *   - Live sync health status (Synced / Stale / Offline Only)
 *   - Online vs Offline record counts with animated counters
 *   - Manual "Deep Sync" trigger button
 *   - FAISS index telemetry
 */

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  RefreshCw, ShieldCheck, Database, CloudOff, Wifi, 
  ChevronDown, ChevronUp, Zap, Server
} from 'lucide-react';
import {
  type SyncStatus,
  type SyncHealthStatus,
  fetchSyncStatus,
  triggerDeepSync,
  getSyncHealthConfig
} from '../services/syncService';

interface SyncStatusIndicatorProps {
  /** Optional compact mode — hides extended details */
  compact?: boolean;
  /** Optional className override */
  className?: string;
}

export default function SyncStatusIndicator({ compact = false, className = '' }: SyncStatusIndicatorProps) {
  const [syncStatus, setSyncStatus] = useState<SyncStatus | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncQuery, setSyncQuery] = useState('');
  const [showSyncInput, setShowSyncInput] = useState(false);

  const loadStatus = useCallback(async () => {
    try {
      const status = await fetchSyncStatus();
      setSyncStatus(status);
    } catch {
      setSyncStatus({
        sync_available: false,
        last_sync_timestamp: 'never',
        total_online_records: 0,
        total_offline_records: 0,
        faiss_index_size: 0,
        online_sources: [],
        sync_health: 'offline_only'
      });
    }
  }, []);

  useEffect(() => {
    loadStatus();
    const interval = setInterval(loadStatus, 60000); // Poll every 60s
    return () => clearInterval(interval);
  }, [loadStatus]);

  const handleTriggerSync = async () => {
    if (!syncQuery.trim()) return;
    setIsSyncing(true);
    try {
      await triggerDeepSync({ query: syncQuery.trim() });
      setShowSyncInput(false);
      setSyncQuery('');
      // Refresh status after triggering
      setTimeout(loadStatus, 2000);
    } catch (err) {
      console.error('[Sync Trigger Error]', err);
    } finally {
      setIsSyncing(false);
    }
  };

  if (!syncStatus) {
    return (
      <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0b0d10]/60 border border-white/5 ${className}`}>
        <div className="w-2 h-2 rounded-full bg-slate-600 animate-pulse" />
        <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
          Loading sync...
        </span>
      </div>
    );
  }

  const healthConfig = getSyncHealthConfig(syncStatus.sync_health as SyncHealthStatus);
  const totalRecords = syncStatus.total_online_records + syncStatus.total_offline_records;
  const onlinePct = totalRecords > 0 ? Math.round((syncStatus.total_online_records / totalRecords) * 100) : 0;

  return (
    <div className={`relative ${className}`}>
      {/* Main Indicator Bar */}
      <motion.div
        layout
        className="rounded-xl border bg-[#0b0d10]/70 backdrop-blur-md overflow-hidden"
        style={{
          borderColor: `color-mix(in srgb, ${healthConfig.dotColor === 'bg-emerald-500' ? '#10b981' : healthConfig.dotColor === 'bg-amber-500' ? '#f59e0b' : '#64748b'} 25%, transparent)`
        }}
      >
        {/* Top Glow Bar */}
        <div className={`h-[1.5px] w-full bg-gradient-to-r from-transparent ${
          syncStatus.sync_health === 'healthy' ? 'via-emerald-500/60' :
          syncStatus.sync_health === 'stale' ? 'via-amber-500/60' :
          'via-slate-500/40'
        } to-transparent`} />

        {/* Header Row */}
        <div 
          className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-white/[0.02] transition-colors"
          onClick={() => !compact && setIsExpanded(prev => !prev)}
        >
          {/* Health Dot */}
          <div className="relative flex-shrink-0">
            <div className={`w-2.5 h-2.5 rounded-full ${healthConfig.dotColor}`} />
            <div className={`absolute inset-0 w-2.5 h-2.5 rounded-full ${healthConfig.dotColor} animate-ping opacity-60`} />
          </div>

          {/* Labels */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-col gap-1">
              <span className={`text-[10px] font-black uppercase tracking-widest leading-none ${healthConfig.textColor}`}>
                {healthConfig.label}
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className={`text-[8px] font-black px-1.5 py-0.5 rounded ${healthConfig.bgColor} ${healthConfig.textColor} border ${healthConfig.borderColor} uppercase tracking-widest leading-none`}>
                  {syncStatus.total_online_records} Online
                </span>
                <span className="text-[8px] font-black px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 uppercase tracking-widest leading-none">
                  {syncStatus.total_offline_records} Cached
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowSyncInput(prev => !prev);
              }}
              className="p-1.5 rounded-lg bg-brand/10 border border-brand/20 text-brand hover:bg-brand/20 transition-all cursor-pointer"
              title="Trigger Deep Sync"
            >
              <Wifi size={12} />
            </button>

            {!compact && (
              <button className="p-1 text-slate-500 hover:text-slate-300 transition-colors cursor-pointer">
                {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
            )}
          </div>
        </div>

        {/* Sync Trigger Input */}
        <AnimatePresence>
          {showSyncInput && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="px-4 pb-3 flex gap-2">
                <input
                  type="text"
                  value={syncQuery}
                  onChange={(e) => setSyncQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleTriggerSync()}
                  placeholder="Enter research query to sync..."
                  className="flex-1 bg-[#0b0d10] border border-white/10 rounded-lg px-3 py-2 text-[11px] text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-brand/50 font-semibold"
                  autoFocus
                />
                <button
                  onClick={handleTriggerSync}
                  disabled={isSyncing || !syncQuery.trim()}
                  className="px-3 py-2 rounded-lg bg-brand/20 border border-brand/30 text-brand text-[10px] font-black uppercase tracking-widest hover:bg-brand/30 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5"
                >
                  <RefreshCw size={10} className={isSyncing ? 'animate-spin' : ''} />
                  {isSyncing ? 'Syncing...' : 'Sync'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Expanded Details Panel */}
        <AnimatePresence>
          {isExpanded && !compact && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden"
            >
              <div className="border-t border-white/5 px-4 py-3 space-y-3">
                {/* Progress Bar — Online vs Offline ratio */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                      Online Coverage
                    </span>
                    <span className="text-[9px] font-black text-white">
                      {onlinePct}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${onlinePct}%` }}
                      transition={{ duration: 0.8, ease: 'easeOut' }}
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500"
                    />
                  </div>
                </div>

                {/* Telemetry Grid */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-white/[0.02] border border-white/5">
                    <Server size={11} className="text-slate-500 flex-shrink-0" />
                    <div>
                      <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest">FAISS Index</div>
                      <div className="text-[11px] font-black text-white">{syncStatus.faiss_index_size} vectors</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-white/[0.02] border border-white/5">
                    <Zap size={11} className="text-slate-500 flex-shrink-0" />
                    <div>
                      <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Last Sync</div>
                      <div className="text-[11px] font-black text-white truncate">
                        {syncStatus.last_sync_timestamp === 'never' ? 'Never' : new Date(syncStatus.last_sync_timestamp).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Detected Online Sources */}
                {syncStatus.online_sources.length > 0 && (
                  <div>
                    <div className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5">
                      Active Sources
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {syncStatus.online_sources.map((src) => (
                        <span 
                          key={src}
                          className="text-[8px] font-black px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase tracking-widest"
                        >
                          {src}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

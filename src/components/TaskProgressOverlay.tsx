import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  RefreshCw, 
  Terminal, 
  CheckCircle, 
  XCircle, 
  Play, 
  Minimize2, 
  Database,
  Cpu,
  Layers
} from 'lucide-react';
import { fetchTaskStatus, TaskState } from '../services/taskService';

interface ProgressOverlayProps {
  taskId: string;
  onComplete: (result: any) => void;
  onClose: () => void;
}

export default function TaskProgressOverlay({ taskId, onComplete, onClose }: ProgressOverlayProps) {
  const [task, setTask] = useState<TaskState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const logTerminalEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    let timerId: any = null;

    const poll = async () => {
      try {
        const status = await fetchTaskStatus(taskId);
        if (!active) return;
        
        setTask(status);
        setError(null);

        if (status.status === 'completed') {
          onComplete(status.result);
        } else if (status.status === 'failed') {
          setError(status.log_messages[status.log_messages.length - 1] || "Asynchronous task execution failed.");
        } else {
          // Poll again in 1000ms
          timerId = setTimeout(poll, 1200);
        }
      } catch (err) {
        if (!active) return;
        logger.warning("Polling error:", err);
        // Retry in 2000ms
        timerId = setTimeout(poll, 2000);
      }
    };

    poll();

    return () => {
      active = false;
      if (timerId) clearTimeout(timerId);
    };
  }, [taskId, onComplete]);

  // Scroll terminal logs to bottom on update
  useEffect(() => {
    if (logTerminalEndRef.current) {
      logTerminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [task?.log_messages]);

  const progress = task?.progress || 0;
  const status = task?.status || 'queued';
  const query = task?.query || 'Ingesting...';
  const logs = task?.log_messages || ["Task initializing..."];

  return (
    <div className="fixed inset-0 z-50 bg-[#07090c]/90 backdrop-blur-xl flex items-center justify-center p-4 select-none">
      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="w-full max-w-2xl bg-[#090b0e] border border-white/10 rounded-3xl p-6 md:p-8 flex flex-col gap-6 shadow-2xl relative overflow-hidden"
      >
        {/* Glow halo header */}
        <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-brand via-cyan-500 to-indigo-500" />
        
        {/* Header section */}
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <span className="bg-brand/10 text-brand px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest border border-brand/20 flex items-center gap-1.5 w-fit">
              <Cpu size={11} className={status === 'processing' ? 'animate-spin' : ''} />
              Hybrid Ingestion In-Progress
            </span>
            <h3 className="text-sm font-black text-white uppercase tracking-tight pt-2">
              Syncing: <span className="text-cyan-400 font-semibold">{query}</span>
            </h3>
            <span className="text-[10px] text-slate-500 font-mono block">ID: {taskId}</span>
          </div>

          <div className="flex items-center gap-2">
            <button 
              onClick={onClose}
              className="px-3 py-1.5 bg-white/5 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-all cursor-pointer border border-white/5 text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5"
              title="Close overlay and let it run in background"
            >
              <Minimize2 size={12} />
              Background
            </button>
          </div>
        </div>

        {/* Progress Display Dials */}
        <div className="flex flex-col items-center justify-center py-6 gap-4">
          <div className="relative size-36 flex items-center justify-center">
            {/* SVG circular track */}
            <svg className="size-full transform -rotate-90">
              <circle 
                cx="72" 
                cy="72" 
                r="64" 
                className="stroke-white/5" 
                strokeWidth="6" 
                fill="transparent" 
              />
              <motion.circle 
                cx="72" 
                cy="72" 
                r="64" 
                className="stroke-brand" 
                strokeWidth="6" 
                fill="transparent" 
                strokeDasharray={402}
                strokeDashoffset={402 - (402 * progress) / 100}
                strokeLinecap="round"
                transition={{ duration: 0.5, ease: "easeOut" }}
              />
            </svg>
            
            {/* Center score */}
            <div className="absolute text-center">
              <span className="text-2xl font-black text-white tracking-tighter">{progress}%</span>
              <span className="text-[9px] text-slate-500 font-extrabold uppercase tracking-widest block mt-0.5">{status}</span>
            </div>
          </div>
          
          <span className="text-xs text-slate-400 font-semibold text-center uppercase tracking-wide leading-relaxed max-w-sm px-4">
            {task?.log_messages?.[task.log_messages.length - 1] || "Waiting for dispatcher pipeline..."}
          </span>
        </div>

        {/* Logs Terminal Console */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-slate-400 select-none">
            <Terminal size={14} className="text-indigo-400" />
            <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wider">BioNLP Pipeline Execution Log</span>
          </div>
          
          <div className="h-44 bg-[#050709] border border-white/5 rounded-2xl p-4 overflow-y-auto font-mono text-[10px] text-slate-400 space-y-2 select-text leading-relaxed">
            {logs.map((log, lIdx) => {
              const isError = log.startsWith("FATAL ERROR:") || log.startsWith("Error");
              const isSuccess = log.includes("successful") || log.includes("complete");
              return (
                <div 
                  key={lIdx} 
                  className={`flex items-start gap-2.5 ${
                    isError ? 'text-red-400 font-bold' : 
                    isSuccess ? 'text-emerald-400 font-bold' : 'text-slate-400'
                  }`}
                >
                  <span className="text-slate-600 select-none font-bold">[{lIdx + 1}]</span>
                  <span className="flex-1 whitespace-pre-wrap">{log}</span>
                </div>
              );
            })}
            <div ref={logTerminalEndRef} />
          </div>
        </div>

        {/* Controls footer */}
        <div className="flex justify-end gap-3.5 border-t border-white/5 pt-5">
          {status === 'completed' && (
            <button 
              onClick={onClose}
              className="px-6 h-11 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black uppercase tracking-widest rounded-xl transition-all cursor-pointer flex items-center gap-2 shadow-lg shadow-emerald-500/10"
            >
              <CheckCircle size={14} />
              Review Cached Insights
            </button>
          )}

          {status === 'failed' && (
            <button 
              onClick={onClose}
              className="px-6 h-11 bg-red-500/10 border border-red-500/30 hover:bg-red-500/20 text-red-400 text-xs font-black uppercase tracking-widest rounded-xl transition-all cursor-pointer flex items-center gap-2"
            >
              <XCircle size={14} />
              Dismiss Error
            </button>
          )}
        </div>

      </motion.div>
    </div>
  );
}

// Minimal logger fallback to prevent any runtime exceptions
const logger = {
  warning: (...args: any[]) => console.warn("[Overlay Warning]", ...args)
};

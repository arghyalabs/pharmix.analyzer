import React from 'react';
import { motion } from 'motion/react';
import { ShieldAlert, BookOpen, AlertTriangle } from 'lucide-react';

interface ContradictionAlertProps {
  assertionA: string;
  assertionB: string;
  paperId?: string;
  confidence?: number;
  className?: string;
}

export default function ContradictionAlert({
  assertionA,
  assertionB,
  paperId,
  confidence = 0.85,
  className = '',
}: ContradictionAlertProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`relative overflow-hidden border border-red-500/25 bg-red-500/5 rounded-2xl p-5 select-none ${className}`}
      style={{
        boxShadow: 'inset 0 1px 0 0 rgba(239,68,68,0.1), 0 10px 30px -15px rgba(0,0,0,0.5)',
      }}
    >
      {/* Decorative vertical stripe */}
      <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-red-500/60" />

      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-3.5">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-red-500/10 text-red-400">
            <ShieldAlert size={14} className="animate-pulse" />
          </div>
          <div>
            <h4 className="text-[10px] font-black text-white uppercase tracking-wider">
              Contradictory Evidence Flagged
            </h4>
            <p className="text-[8px] text-slate-500 font-extrabold uppercase tracking-widest mt-0.5">
              Explainable Conflict Scanner
            </p>
          </div>
        </div>

        {/* Confidence Meter Badge */}
        <div className="flex items-center gap-1 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-md text-red-400 text-[8px] font-extrabold tracking-wider uppercase">
          <AlertTriangle size={8} />
          <span>Risk: {Math.round(confidence * 100)}%</span>
        </div>
      </div>

      {/* Assertion Comparison Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4 text-[11px] leading-relaxed">
        {/* Assertion A */}
        <div className="bg-[#0b0d10]/40 border border-white/5 p-3.5 rounded-xl">
          <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block mb-1">
            Assertion A
          </span>
          <p className="text-slate-300 italic">
            "{assertionA}"
          </p>
        </div>

        {/* Assertion B */}
        <div className="bg-[#0b0d10]/40 border border-red-500/5 p-3.5 rounded-xl border-dashed">
          <span className="text-[8px] font-black text-red-400/80 uppercase tracking-widest block mb-1">
            Assertion B (Opposing)
          </span>
          <p className="text-slate-300 italic">
            "{assertionB}"
          </p>
        </div>
      </div>

      {/* Provenance Footer */}
      {paperId && (
        <div className="flex items-center gap-2 text-[9px] text-slate-500 font-bold uppercase border-t border-white/5 pt-3">
          <BookOpen size={11} className="text-slate-600" />
          <span>Provenance Index:</span>
          <a
            href={`https://pubmed.ncbi.nlm.nih.gov/${paperId}/`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-red-400 hover:text-red-300 hover:underline transition-all flex items-center gap-1 font-extrabold lowercase tracking-tight normal-case"
          >
            PMID: {paperId}
          </a>
        </div>
      )}
    </motion.div>
  );
}

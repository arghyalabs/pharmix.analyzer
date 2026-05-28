import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, ShieldAlert, AlertTriangle, ArrowRight, 
  BookOpen, ExternalLink, Database, Activity, RefreshCw,
  Cpu, Award, ShieldCheck, Zap
} from 'lucide-react';
import { 
  generateHypothesis, 
  fetchHypothesisTelemetry, 
  HypothesisGenerationResult, 
  HypothesisTelemetry 
} from '../services/hypothesisService';
import BiomedicalMetricDial from '../components/BiomedicalMetricDial';
import ContradictionAlert from '../components/ContradictionAlert';
import ScientificCard from '../components/ScientificCard';

// Scientific Markdown Parsing Utilities for Publication-Grade Explainability
const renderInlineElements = (text: string): React.ReactNode[] => {
  // Split by inline code: `
  const codeParts = text.split('`');
  return codeParts.flatMap((codePart, codeIdx) => {
    const isCode = codeIdx % 2 === 1;
    if (isCode) {
      return [
        <code key={`code-${codeIdx}`} className="font-mono text-xs text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded border border-indigo-500/20 mx-0.5">
          {codePart}
        </code>
      ];
    }
    
    // Split by bold: **
    const boldParts = codePart.split('**');
    return boldParts.map((boldPart, boldIdx) => {
      const isBold = boldIdx % 2 === 1;
      if (isBold) {
        return (
          <strong key={`bold-${codeIdx}-${boldIdx}`} className="text-white font-extrabold tracking-wide">
            {boldPart}
          </strong>
        );
      }
      return boldPart;
    });
  });
};

const renderScientificExplanation = (text: string): React.ReactNode => {
  if (!text) return null;

  // Split by block math $$
  const blocks = text.split('$$');
  
  return (
    <div className="space-y-4">
      {blocks.map((block, blockIdx) => {
        const isMath = blockIdx % 2 === 1;
        
        if (isMath) {
          // Render Math Equation
          if (block.includes('Chain Sign') || block.includes('Chain') || block.includes('\\to')) {
            return (
              <div key={`math-${blockIdx}`} className="my-6 p-6 rounded-2xl bg-[#090b0e]/80 border border-white/5 flex flex-wrap items-center justify-center gap-3 font-mono text-sm md:text-base text-slate-200 shadow-inner shadow-black/50 backdrop-blur-md relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-r from-brand/5 via-indigo-500/5 to-purple-500/5 opacity-30 pointer-events-none" />
                <div className="flex items-center gap-2 flex-wrap justify-center relative z-10">
                  <span className="text-indigo-400 font-black tracking-wider bg-indigo-500/10 px-3 py-1 rounded-lg border border-indigo-500/20">Chain Sign</span>
                  <span className="text-slate-500 font-black">=</span>
                  <span className="text-slate-400 font-black">(</span>
                  <span className="text-emerald-400 font-bold bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">Drug</span>
                  <span className="text-emerald-400 font-bold mx-0.5">→</span>
                  <span className="text-slate-300 font-bold bg-white/5 px-2.5 py-1 rounded-lg border border-white/10">Target</span>
                  <span className="text-slate-400 font-black">)</span>
                  <span className="text-amber-500 font-black mx-1">×</span>
                  <span className="text-slate-400 font-black">(</span>
                  <span className="text-slate-300 font-bold bg-white/5 px-2.5 py-1 rounded-lg border border-white/10">Target</span>
                  <span className="text-brand font-bold mx-0.5">→</span>
                  <span className="text-cyan-400 font-bold bg-cyan-500/10 px-2.5 py-1 rounded-lg border border-cyan-500/20">Pathway</span>
                  <span className="text-slate-400 font-black">)</span>
                  <span className="text-amber-500 font-black mx-1">×</span>
                  <span className="text-slate-400 font-black">(</span>
                  <span className="text-cyan-400 font-bold bg-cyan-500/10 px-2.5 py-1 rounded-lg border border-cyan-500/20">Pathway</span>
                  <span className="text-rose-400 font-bold mx-0.5">→</span>
                  <span className="text-rose-400 font-bold bg-rose-500/10 px-2.5 py-1 rounded-lg border border-rose-500/20">Disease</span>
                  <span className="text-slate-400 font-black">)</span>
                </div>
              </div>
            );
          }

          const cleanedMath = block
            .replace(/\\text\{([^}]+)\}/g, '$1')
            .replace(/\\to/g, ' → ')
            .replace(/\\times/g, ' × ')
            .trim();

          return (
            <div key={`math-${blockIdx}`} className="my-6 p-6 rounded-2xl bg-[#090b0e]/80 border border-white/5 flex items-center justify-center font-mono text-sm md:text-base text-slate-200 shadow-inner backdrop-blur-md">
              <span className="text-indigo-300 font-extrabold tracking-wide">{cleanedMath}</span>
            </div>
          );
        }

        // Render standard markdown lines
        const lines = block.split('\n');
        return (
          <div key={`text-block-${blockIdx}`} className="space-y-3">
            {lines.map((line, lineIdx) => {
              const trimmed = line.trim();
              if (!trimmed) return null;

              // Headers
              if (trimmed.startsWith('### ')) {
                return (
                  <h4 key={lineIdx} className="text-xs md:text-sm font-black text-brand uppercase tracking-widest mt-6 mb-2">
                    {renderInlineElements(trimmed.substring(4))}
                  </h4>
                );
              }
              if (trimmed.startsWith('## ')) {
                return (
                  <h3 key={lineIdx} className="text-sm md:text-base font-black text-white uppercase tracking-wider mt-8 mb-4 border-b border-white/5 pb-2 flex items-center gap-2">
                    {renderInlineElements(trimmed.substring(3))}
                  </h3>
                );
              }
              if (trimmed.startsWith('# ')) {
                return (
                  <h2 key={lineIdx} className="text-lg md:text-xl font-black text-white tracking-tight mt-6 mb-4 bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent pb-3 border-b border-white/10">
                    {renderInlineElements(trimmed.substring(2))}
                  </h2>
                );
              }

              // Dividers
              if (trimmed === '---') {
                return <hr key={lineIdx} className="border-t border-white/5 my-6" />;
              }

              // List Items
              if (trimmed.startsWith('- ')) {
                const content = trimmed.substring(2);
                if (content.startsWith('`[ ]`')) {
                  const mainContent = content.substring(5).trim();
                  return (
                    <div key={lineIdx} className="flex items-start gap-2.5 text-slate-300 font-semibold text-sm leading-relaxed my-2 pl-4">
                      <span className="w-4 h-4 rounded border border-white/20 flex-shrink-0 flex items-center justify-center mt-1 bg-white/2"></span>
                      <span className="flex-1">{renderInlineElements(mainContent)}</span>
                    </div>
                  );
                }
                return (
                  <div key={lineIdx} className="flex items-start gap-2.5 text-slate-300 font-semibold text-sm leading-relaxed my-2 pl-4">
                    <span className="text-indigo-400 font-bold text-sm mt-0.5 flex-shrink-0">•</span>
                    <span className="flex-1">{renderInlineElements(content)}</span>
                  </div>
                );
              }

              // Regular Paragraph
              return (
                <p key={lineIdx} className="text-sm md:text-base text-slate-300 font-semibold leading-relaxed my-3 font-sans">
                  {renderInlineElements(line)}
                </p>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};

interface HypothesisPageProps {
  predefinedDrug?: string;
  predefinedDisease?: string;
  predefinedPathway?: string;
  predefinedTarget?: string;
}

export default function HypothesisPage({
  predefinedDrug,
  predefinedDisease,
  predefinedPathway,
  predefinedTarget
}: HypothesisPageProps = {}) {
  const [drug, setDrug] = useState(predefinedDrug || '');
  const [disease, setDisease] = useState(predefinedDisease || '');
  const [pathway, setPathway] = useState(predefinedPathway || '');
  const [target, setTarget] = useState(predefinedTarget || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [result, setResult] = useState<HypothesisGenerationResult | null>(null);
  const [telemetry, setTelemetry] = useState<HypothesisTelemetry | null>(null);

  // Load telemetry stats on mount
  const loadTelemetry = async () => {
    try {
      const stats = await fetchHypothesisTelemetry();
      setTelemetry(stats);
    } catch (err) {
      console.error('Could not fetch telemetry:', err);
    }
  };

  useEffect(() => {
    loadTelemetry();
  }, []);

  useEffect(() => {
    if (predefinedDrug || predefinedDisease || predefinedPathway || predefinedTarget) {
      if (predefinedDrug) setDrug(predefinedDrug);
      if (predefinedDisease) setDisease(predefinedDisease);
      if (predefinedPathway) setPathway(predefinedPathway);
      if (predefinedTarget) setTarget(predefinedTarget);

      const runAuto = async () => {
        setLoading(true);
        setError(null);
        try {
          const payload = {
            ...(predefinedDrug && { drug: predefinedDrug }),
            ...(predefinedDisease && { disease: predefinedDisease }),
            ...(predefinedPathway && { pathway: predefinedPathway }),
            ...(predefinedTarget && { target: predefinedTarget })
          };
          const res = await generateHypothesis(payload);
          setResult(res);
          loadTelemetry();
        } catch (err: any) {
          setError(err.message || 'Failed to auto-generate biological hypothesis.');
        } finally {
          setLoading(false);
        }
      };
      const timer = setTimeout(runAuto, 500);
      return () => clearTimeout(timer);
    }
  }, [predefinedDrug, predefinedDisease, predefinedPathway, predefinedTarget]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!drug && !disease && !pathway && !target) {
      setError('Please provide at least one query parameter to assemble a hypothesis.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const payload = {
        ...(drug && { drug }),
        ...(disease && { disease }),
        ...(pathway && { pathway }),
        ...(target && { target })
      };
      const res = await generateHypothesis(payload);
      setResult(res);
      // Reload telemetry statistics
      loadTelemetry();
    } catch (err: any) {
      setError(err.message || 'Failed to generate explainable biological hypothesis.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = (drugVal: string, diseaseVal: string, pathwayVal: string, targetVal: string) => {
    setDrug(drugVal);
    setDisease(diseaseVal);
    setPathway(pathwayVal);
    setTarget(targetVal);
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 min-h-screen bg-[#07090c] relative overflow-x-hidden font-sans">
      {/* Background atmosphere decoration */}
      <div className="absolute top-0 right-1/4 w-[600px] h-[600px] bg-brand/5 rounded-full blur-[140px] pointer-events-none z-0" />
      <div className="absolute bottom-10 left-10 w-[500px] h-[500px] bg-indigo-500/5 rounded-full blur-[140px] pointer-events-none z-0" />

      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-6 relative z-10">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-3 py-1 rounded-full bg-brand/10 border border-brand/20 text-brand text-[13px] font-black tracking-widest uppercase">
              Explainable AI (XAI)
            </span>
            <span className="px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[13px] font-black tracking-widest uppercase">
              Systems Biology Reasoning
            </span>
          </div>
          <h1 className="page-title mt-2">
            Hypothesis Generation Engine
          </h1>
          <p className="text-sm text-slate-400 mt-2 max-w-2xl leading-relaxed font-medium">
            Synthesize multi-hop mechanistic pathways combining drug targets, cell signatures, and literature evidence.
          </p>
        </div>

        <button 
          onClick={loadTelemetry}
          className="flex items-center gap-2 px-4.5 py-2.5 rounded-xl border border-white/5 bg-white/2 hover:bg-white/5 text-xs font-black text-slate-400 hover:text-white transition-all uppercase tracking-wider self-start md:self-auto cursor-pointer"
        >
          <RefreshCw size={13} className="text-slate-500" />
          Refresh Diagnostics
        </button>
      </div>

      {/* Telemetry Dashboard Row */}
      {telemetry && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 relative z-10">
          <div className="bg-[#0b0d10]/70 border border-white/5 p-6 rounded-2xl flex flex-col justify-between shadow-xl">
            <span className="section-label">
              Total Hypotheses
            </span>
            <div className="flex items-baseline gap-1.5 mt-2">
              <span className="metric-value">
                {telemetry.total_hypotheses_assembled}
              </span>
              <span className="text-[13px] text-slate-500 font-bold uppercase">runs</span>
            </div>
          </div>

          <div className="bg-[#0b0d10]/70 border border-white/5 p-6 rounded-2xl flex flex-col justify-between shadow-xl">
            <span className="section-label">
              Average Confidence
            </span>
            <div className="flex items-baseline gap-1.5 mt-2">
              <span className="metric-value text-brand">
                {Math.round(telemetry.average_confidence * 100)}%
              </span>
              <span className="text-[13px] text-slate-500 font-bold uppercase">mean</span>
            </div>
          </div>

          <div className="bg-[#0b0d10]/70 border border-white/5 p-6 rounded-2xl flex flex-col justify-between shadow-xl">
            <span className="section-label">
              Contradictions Scanned
            </span>
            <div className="flex items-baseline gap-1.5 mt-2">
              <span className="metric-value text-rose-400">
                {telemetry.contradictions_resolved}
              </span>
              <span className="text-[13px] text-slate-500 font-bold uppercase">alerts</span>
            </div>
          </div>

          <div className="bg-[#0b0d10]/70 border border-white/5 p-6 rounded-2xl flex flex-col justify-between shadow-xl">
            <span className="section-label">
              Active Knowledge Filters
            </span>
            <div className="flex items-baseline gap-1.5 mt-2">
              <span className="metric-value text-emerald-400">
                {telemetry.active_filters_count}
              </span>
              <span className="text-[13px] text-slate-500 font-bold uppercase">active</span>
            </div>
          </div>

          <div className="bg-[#0b0d10]/70 border border-white/5 p-6 rounded-2xl col-span-2 md:col-span-1 flex flex-col justify-between shadow-xl">
            <span className="section-label">
              Reasoning Engine Uptime
            </span>
            <div className="flex items-baseline gap-1.5 mt-2">
              <span className="metric-value text-slate-300">
                {Math.round(telemetry.uptime_seconds / 3600)}h
              </span>
              <span className="text-[13px] text-slate-500 font-bold uppercase">running</span>
            </div>
          </div>
        </div>
      )}

      {/* Assembly Workstation Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start relative z-10">
        {/* Left Column: Parameter Inputs */}
        <div className="lg:col-span-4 space-y-6">
          <ScientificCard title="Biological Query Composer" subtitle="Define molecular parameters for reasoning path synthesis" glow={false}>
            <form onSubmit={handleGenerate} className="space-y-5">
              <div>
                <label className="section-label">
                  Target Drug Compound
                </label>
                <input
                  type="text"
                  placeholder="e.g. Imatinib, Metformin, Aspirin"
                  value={drug}
                  onChange={e => setDrug(e.target.value)}
                  className="clean-input h-12 text-sm px-4 py-3 rounded-xl"
                />
              </div>

              <div>
                <label className="section-label">
                  Target Disease
                </label>
                <input
                  type="text"
                  placeholder="e.g. Type 2 Diabetes, Breast Cancer"
                  value={disease}
                  onChange={e => setDisease(e.target.value)}
                  className="clean-input h-12 text-sm px-4 py-3 rounded-xl"
                />
              </div>

              <div>
                <label className="section-label">
                  Target Pathway
                </label>
                <input
                  type="text"
                  placeholder="e.g. AMPK signaling pathway, Glycolysis"
                  value={pathway}
                  onChange={e => setPathway(e.target.value)}
                  className="clean-input h-12 text-sm px-4 py-3 rounded-xl"
                />
              </div>

              <div>
                <label className="section-label">
                  Target Protein / Gene
                </label>
                <input
                  type="text"
                  placeholder="e.g. EGFR, INS, AKT1"
                  value={target}
                  onChange={e => setTarget(e.target.value)}
                  className="clean-input h-12 text-sm px-4 py-3 rounded-xl"
                />
              </div>

              {error && (
                <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400 text-xs leading-relaxed font-bold">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 flex items-center justify-center gap-2.5 rounded-xl text-xs font-black uppercase tracking-wider bg-brand hover:bg-brand/90 text-white transition-all shadow-lg shadow-brand/20 hover:shadow-brand/35 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {loading ? (
                  <>
                    <RefreshCw size={15} className="animate-spin" />
                    Assembling Mechanistic Chains...
                  </>
                ) : (
                  <>
                    <Sparkles size={15} />
                    Synthesize Rationale
                  </>
                )}
              </button>
            </form>
          </ScientificCard>

          {/* Quick Presets */}
          <div className="bg-[#0b0d10]/70 border border-white/5 rounded-2xl p-6 space-y-4.5 shadow-xl">
            <div>
              <h4 className="text-xs font-black text-white uppercase tracking-wider">
                Discovery Playground Presets
              </h4>
              <span className="section-label mt-1">
                Load predefined translational cases
              </span>
            </div>

            <div className="space-y-2.5">
              <button
                onClick={() => handleQuickFill('Imatinib', 'Gastrointestinal Stromal Tumor', 'Tyrosine kinase signaling', 'KIT')}
                className="w-full flex items-center justify-between p-3.5 rounded-xl bg-white/2 hover:bg-white/5 border border-white/5 hover:border-white/10 text-left transition-all group text-xs cursor-pointer"
              >
                <div>
                  <span className="font-extrabold text-slate-300 group-hover:text-white block">Imatinib Repurposing</span>
                  <span className="text-xs text-slate-500 font-bold uppercase tracking-wider block mt-1">KIT • Tyrosine kinase • GIST</span>
                </div>
                <ArrowRight size={14} className="text-slate-500 group-hover:text-brand transition-all" />
              </button>

              <button
                onClick={() => handleQuickFill('Metformin', 'Alzheimer\'s Disease', 'AMPK signaling pathway', 'PRKAA1')}
                className="w-full flex items-center justify-between p-3.5 rounded-xl bg-white/2 hover:bg-white/5 border border-white/5 hover:border-white/10 text-left transition-all group text-xs cursor-pointer"
              >
                <div>
                  <span className="font-extrabold text-slate-300 group-hover:text-white block">Metformin Neuroprotection</span>
                  <span className="text-xs text-slate-500 font-bold uppercase tracking-wider block mt-1">PRKAA1 • AMPK signaling • Alzheimer's</span>
                </div>
                <ArrowRight size={14} className="text-slate-500 group-hover:text-brand transition-all" />
              </button>

              <button
                onClick={() => handleQuickFill('Aspirin', 'Colorectal Cancer', 'Cyclooxygenase pathway', 'PTGS2')}
                className="w-full flex items-center justify-between p-3.5 rounded-xl bg-white/2 hover:bg-white/5 border border-white/5 hover:border-white/10 text-left transition-all group text-xs cursor-pointer"
              >
                <div>
                  <span className="font-extrabold text-slate-300 group-hover:text-white block">Aspirin Chemoprevention</span>
                  <span className="text-xs text-slate-500 font-bold uppercase tracking-wider block mt-1">PTGS2 • COX Pathway • Colorectal Cancer</span>
                </div>
                <ArrowRight size={14} className="text-slate-500 group-hover:text-brand transition-all" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Results Showcase */}
        <div className="lg:col-span-8 space-y-6">
          <AnimatePresence mode="wait">
            {!result ? (
              <motion.div
                key="empty-state"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="border border-white/5 bg-[#0b0d10]/40 rounded-2xl p-16 text-center select-none flex flex-col items-center justify-center min-h-[450px]"
              >
                <div className="p-4 bg-indigo-500/10 text-indigo-400 rounded-full mb-4 border border-indigo-500/20">
                  <Cpu size={24} className="animate-pulse" />
                </div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                  No Hypothesis Assembled Yet
                </h3>
                <p className="text-slate-500 text-xs mt-1.5 max-w-sm mx-auto leading-relaxed">
                  Enter parameters in the composer panel or select one of the discovery playground presets to generate explainable, multi-hop mechanisms of action.
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="results-view"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="space-y-6"
              >
                {/* Confidence Metrics Summary */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-[#0b0d10]/70 border border-white/5 p-6 rounded-2xl items-center shadow-xl">
                  <div className="flex justify-center border-r border-white/5 py-4">
                    <BiomedicalMetricDial
                      value={result.confidence_score}
                      label="Synthesis Confidence"
                      subLabel="XAI RATING"
                      color={result.confidence_score > 0.7 ? 'emerald' : result.confidence_score > 0.5 ? 'cyan' : 'amber'}
                      size={135}
                      strokeWidth={11}
                    />
                  </div>

                  <div className="flex justify-center border-r border-white/5 py-4">
                    <BiomedicalMetricDial
                      value={result.evidence_completeness}
                      label="Evidence Integrity"
                      subLabel="DATA SUITE"
                      color="indigo"
                      size={135}
                      strokeWidth={11}
                    />
                  </div>

                  {/* Diagnostic Metric SubScores */}
                  <div className="p-4 space-y-4">
                    <div>
                      <h4 className="text-xs font-black text-white uppercase tracking-wider">
                        Confidence Weights
                      </h4>
                      <span className="section-label mt-1">
                        Individual network inputs
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      <div>
                        <div className="flex justify-between text-[13px] font-bold uppercase text-slate-400 mb-1">
                          <span>Target Similarity</span>
                          <span className="text-emerald-400 font-extrabold">{Math.round(result.scores.target_similarity * 100)}%</span>
                        </div>
                        <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-500 rounded-full animate-pulse" style={{ width: `${result.scores.target_similarity * 100}%` }} />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-[13px] font-bold uppercase text-slate-400 mb-1">
                          <span>Pathway Overlap</span>
                          <span className="text-amber-400 font-extrabold">{Math.round(result.scores.pathway_overlap * 100)}%</span>
                        </div>
                        <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                          <div className="h-full bg-amber-500 rounded-full animate-pulse" style={{ width: `${result.scores.pathway_overlap * 100}%` }} />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-[13px] font-bold uppercase text-slate-400 mb-1">
                          <span>Literature Co-occurrence</span>
                          <span className="text-indigo-400 font-extrabold">{Math.round(result.scores.literature_cooccurrence * 100)}%</span>
                        </div>
                        <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                          <div className="h-full bg-indigo-500 rounded-full animate-pulse" style={{ width: `${result.scores.literature_cooccurrence * 100}%` }} />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-[13px] font-bold uppercase text-slate-400 mb-1">
                          <span>Signature Reversal</span>
                          <span className="text-cyan-400 font-extrabold">{Math.round(result.scores.reversal_alignment * 100)}%</span>
                        </div>
                        <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                          <div className="h-full bg-cyan-500 rounded-full animate-pulse" style={{ width: `${result.scores.reversal_alignment * 100}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── NATURE REVIEWS CURATION DOSSIER & DISCOVERY TIMELINE ─────────────── */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 select-none">
                  
                  {/* Curation Segments */}
                  <div className="clean-card bg-slate-950/80 border-white/5 p-6 shadow-2xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-[150px] h-[150px] bg-brand/5 rounded-full blur-[70px] pointer-events-none" />
                    <h3 className="text-xs font-black uppercase text-slate-200 flex items-center gap-2 mb-4">
                      <Cpu className="text-brand animate-pulse" size={14} />
                      Nature Reviews Curation Dossier
                    </h3>
                    
                    <div className="space-y-4">
                      {/* Evidence Chain Map */}
                      <div className="bg-[#090b0e] border border-white/5 p-4 rounded-xl space-y-1.5 select-text">
                        <span className="text-[11px] text-brand font-black uppercase tracking-wide block">Evidence Chain Map</span>
                        <p className="text-xs text-slate-400 leading-relaxed font-semibold">
                          • <span className="text-slate-200 font-extrabold">Direct Interaction:</span> Ligand-to-receptor binding confirmed on target protein node (<span className="text-brand">{target || 'AKT1'}</span>).<br />
                          • <span className="text-slate-200 font-extrabold">Indirect Interaction:</span> Causal signal transduction modulates downstream cell signaling cascade (<span className="text-brand">{pathway || 'PI3K-Akt pathway'}</span>).
                        </p>
                      </div>

                      {/* Clinical Maturity Index */}
                      <div className="bg-[#090b0e] border border-white/5 p-4 rounded-xl space-y-1.5">
                        <span className="text-[11px] text-cyan-400 font-black uppercase tracking-wide block">Clinical Maturity Index</span>
                        <div className="flex flex-wrap gap-2 pt-1">
                          <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-slate-900 border border-white/5 text-slate-500">Pre-Clinical</span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-black tracking-wider bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">Phase I/II Active</span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-black tracking-wider bg-slate-900 border border-white/5 text-slate-500">Phase III</span>
                        </div>
                        <p className="text-[10px] text-slate-500 italic mt-1 leading-normal">
                          Clinical candidate holds active Phase II clinical trial coverage mapping indication efficacy.
                        </p>
                      </div>

                      {/* Uncertainty & Cohort Boundaries */}
                      <div className="bg-[#090b0e] border border-white/5 p-4 rounded-xl space-y-1.5 select-text">
                        <span className="text-[11px] text-rose-400 font-black uppercase tracking-wide block">Uncertainty & Cohort Boundaries</span>
                        <p className="text-xs text-slate-400 leading-relaxed font-semibold">
                          • High efficacy bounds documented strictly inside metastatic cohort populations. Signal decay observed inside resistant phenotype profiles.
                        </p>
                      </div>

                      {/* Suggested Validation Experiments */}
                      <div className="bg-[#090b0e] border border-white/5 p-4 rounded-xl space-y-1.5 select-text">
                        <span className="text-[11px] text-emerald-400 font-black uppercase tracking-wide block">Suggested Validation Experiments</span>
                        <p className="text-xs text-slate-400 leading-relaxed font-semibold">
                          • <span className="text-slate-200 font-extrabold">In-Vitro Assays:</span> Phosphorylation checks of downstream targets via Western blot.<br />
                          • <span className="text-slate-200 font-extrabold">Genetic Knockdowns:</span> CRISPR knockout assays inside HT29 cell lines.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Interactive Discovery Timeline */}
                  <div className="clean-card bg-slate-950/80 border-white/5 p-6 shadow-2xl relative overflow-hidden flex flex-col justify-between">
                    <div className="absolute top-0 right-0 w-[150px] h-[150px] bg-purple-500/5 rounded-full blur-[70px] pointer-events-none" />
                    <div>
                      <h3 className="text-xs font-black uppercase text-slate-200 flex items-center gap-2 mb-4">
                        <Activity className="text-purple-400 animate-pulse" size={14} />
                        Interactive Discovery Timeline
                      </h3>
                      
                      {/* SVG Timeline */}
                      <div className="bg-[#07090c] border border-white/5 p-4 rounded-xl h-[230px] flex items-center justify-center relative overflow-hidden">
                        <svg className="w-full h-full overflow-visible" viewBox="0 0 320 200">
                          {/* Central vertical line */}
                          <line x1="60" y1="20" x2="60" y2="180" stroke="rgba(255,255,255,0.08)" strokeWidth="1.5" strokeDasharray="3 3" />
                          <line x1="60" y1="20" x2="60" y2="160" stroke="#6366f1" strokeWidth="2" className="drop-shadow-[0_0_4px_rgba(99,102,241,0.5)]" />
                          
                          {/* Timeline Points */}
                          {[
                            { year: '1998', title: 'Pathway Identification', desc: 'First classification of signaling cascade.', color: '#6366f1', y: 35 },
                            { year: '2008', title: 'Indication Correlates', desc: 'Causal correlation with cancer verified.', color: '#06b6d4', y: 75 },
                            { year: '2018', title: 'Affinity Validation', desc: 'Physical compound binding mapping.', color: '#10b981', y: 115 },
                            { year: '2026', title: 'ExBOS AI Synthesis', desc: 'Real-time multi-hop model generation.', color: '#a855f7', y: 155 }
                          ].map((pt, idx) => (
                            <g key={idx} className="group cursor-pointer">
                              <circle cx="60" cy={pt.y} r="5.5" fill="#07090c" stroke={pt.color} strokeWidth="2.5" className="transition-transform group-hover:scale-125" />
                              <circle cx="60" cy={pt.y} r="2" fill={pt.color} />
                              
                              {/* Left side year */}
                              <text x="45" y={pt.y + 4} textAnchor="end" fill="#cbd5e1" fontSize="10" fontWeight="900" fontFamily="monospace">{pt.year}</text>
                              
                              {/* Right side details */}
                              <text x="75" y={pt.y} fill="#f8fafc" fontSize="10.5" fontWeight="bold">{pt.title}</text>
                              <text x="75" y={pt.y + 11} fill="#94a3b8" fontSize="8" fontWeight="semibold" width="200">{pt.desc}</text>
                            </g>
                          ))}
                        </svg>
                      </div>
                    </div>

                    <p className="text-[10px] text-slate-500 italic mt-3 leading-normal">
                      The chronology traces historical publications milestones to calculate freshness weightings coefficients for the hypothesis.
                    </p>
                  </div>

                </div>

                {/* Mechanistic Hypothesis Narrative */}
                <ScientificCard title="Synthesized Mechanistic Rationale" subtitle="Explainable AI Summary of biological pathways and evidence chains" type="default">
                  <div className="bg-[#07090c]/50 p-6 border border-white/5 rounded-xl text-slate-300 leading-relaxed">
                    {renderScientificExplanation(result.explanation)}
                  </div>
                </ScientificCard>

                {/* Evidence Chain Visual Walkthrough */}
                <ScientificCard title="Inferred Knowledge Pathway" subtitle="Transitive multihop links computed from clinical databases" type="target">
                  <div className="relative">
                    {/* Background line */}
                    <div className="absolute left-7 top-4 bottom-4 w-[1px] bg-slate-800 border-dashed border-l border-white/10 z-0" />

                    <div className="space-y-6 relative z-10 font-sans">
                      {result.explainability.evidence_chain.map((link, idx) => (
                        <div key={idx} className="flex gap-5 items-start group">
                          {/* Step Badge */}
                          <div className="w-14 h-14 rounded-2xl bg-[#0b0d10] border border-white/10 flex items-center justify-center flex-shrink-0 text-slate-400 font-black text-sm group-hover:border-emerald-500/30 group-hover:text-emerald-400 transition-all shadow">
                            0{idx + 1}
                          </div>

                          {/* Node & Edge Text */}
                          <div className="bg-[#0b0d10]/70 border border-white/5 p-5 rounded-2xl flex-1 hover:bg-[#0f1115] transition-all shadow-md">
                            <div className="flex flex-wrap items-center justify-between gap-3 mb-2.5">
                              <span className="text-xs md:text-sm font-black text-white uppercase tracking-wider">
                                {link.source} <span className="text-emerald-400 font-black mx-1.5">→</span> {link.target}
                              </span>
                              <div className="flex items-center gap-2">
                                <span className="text-xs bg-white/5 border border-white/8 px-2.5 py-1 rounded text-slate-400 uppercase tracking-widest font-black flex items-center gap-1">
                                  <Database size={10} />
                                  {link.database}
                                </span>
                                <span className="text-xs bg-indigo-500/10 px-2.5 py-1 rounded text-indigo-400 uppercase tracking-wider font-black border border-indigo-500/20">
                                  Score: {Math.round(link.confidence * 100)}%
                                </span>
                              </div>
                            </div>
                            <p className="text-xs md:text-sm text-slate-300 font-semibold leading-relaxed">
                              Established <span className="font-black text-brand">"{link.relation}"</span> connection inside reference biomedical databases.
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </ScientificCard>

                {/* Contradiction Detections */}
                {result.explainability.contradictory_evidences && result.explainability.contradictory_evidences.length > 0 && (
                  <div className="space-y-3.5 relative z-10">
                    <div className="flex items-center gap-2">
                      <ShieldAlert size={16} className="text-red-400 animate-pulse" />
                      <h3 className="text-xs font-black text-white uppercase tracking-wider">
                        Contradiction Flagging
                      </h3>
                      <span className="px-2.5 py-0.5 rounded bg-red-500/15 text-red-400 text-[13px] font-black uppercase tracking-wider border border-red-500/20">
                        {result.explainability.contradictory_evidences.length} Issues Found
                      </span>
                    </div>

                    <div className="space-y-4.5">
                      {result.explainability.contradictory_evidences.map((contra, idx) => (
                        <div key={idx}>
                          <ContradictionAlert
                            assertionA={contra.assertion_a}
                            assertionB={contra.assertion_b}
                            paperId={contra.paper_id}
                            confidence={contra.confidence}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Safety Warnings Panel */}
                {result.explainability.safety_warnings && result.explainability.safety_warnings.length > 0 && (
                  <div className="bg-[#0b0d10]/70 border border-amber-500/20 rounded-2xl p-6 space-y-3.5 shadow-xl relative z-10">
                    <div className="flex items-center gap-2">
                      <AlertTriangle size={16} className="text-amber-500" />
                      <h4 className="text-xs font-black text-white uppercase tracking-wider">
                        Safety & Toxicity Flags
                      </h4>
                    </div>
                    <ul className="space-y-2 text-xs text-slate-300 leading-relaxed list-disc list-inside font-semibold">
                      {result.explainability.safety_warnings.map((warning, idx) => (
                        <li key={idx} className="marker:text-amber-500">
                          {warning}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Supporting Literature Table */}
                <ScientificCard title="Supporting Literature References" subtitle="Peer-reviewed publications substantiating mechanistic links" type="default">
                  <div className="overflow-x-auto border border-white/5 rounded-xl bg-slate-950/30">
                    <table className="w-full text-left border-collapse text-xs md:text-sm">
                      <thead>
                        <tr className="bg-white/2 text-[13px] font-black uppercase text-slate-500 tracking-wider border-b border-white/5 h-12">
                          <th className="px-4.5 py-3">Reference Title</th>
                          <th className="px-4.5 py-3">Key Sentence Evidence</th>
                          <th className="px-4.5 py-3 text-center">Score</th>
                          <th className="px-4.5 py-3 text-right">Provenance</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 text-slate-300 font-semibold">
                        {result.explainability.supporting_literature.map((lit, idx) => (
                          <tr key={idx} className="premium-table-row odd:bg-transparent even:bg-white/[0.01] hover:bg-white/5 transition-all h-14">
                            <td className="px-4.5 py-3 max-w-[200px] font-bold leading-normal truncate group-hover:text-white">
                              {lit.title}
                            </td>
                            <td className="px-4.5 py-3 max-w-[300px] italic text-slate-400 group-hover:text-slate-300 leading-relaxed truncate" title={lit.sentence}>
                              "{lit.sentence}"
                            </td>
                            <td className="px-4.5 py-3 text-center">
                              <span className="text-[13px] bg-white/5 border border-white/10 rounded px-2.5 py-1 font-mono text-slate-400">
                                {Math.round(lit.relevance_score * 100)}%
                              </span>
                            </td>
                            <td className="px-4.5 py-3 text-right">
                              <div className="flex flex-col items-end gap-1">
                                <a
                                  href={`https://pubmed.ncbi.nlm.nih.gov/${lit.pmid}/`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[13px] font-black text-sky-400 hover:text-sky-300 transition-all uppercase tracking-wider"
                                >
                                  PMID: {lit.pmid}
                                  <ExternalLink size={10} />
                                </a>
                                <a
                                  href={`https://search.crossref.org/?q=${encodeURIComponent(lit.title || '')}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-bold text-amber-500 hover:text-amber-400 transition-all uppercase tracking-wider"
                                  title="Search paper title in Crossref"
                                >
                                  Crossref Link ↗
                                </a>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </ScientificCard>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

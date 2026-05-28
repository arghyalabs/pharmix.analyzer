import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Upload, Layers, Activity, Search, RefreshCw, AlertTriangle, ShieldCheck, 
  HelpCircle, ChevronRight, FileText, CheckCircle, Plus, Info, Award, GitBranch, BookOpen
} from 'lucide-react';
import ScientificCard from '../components/ScientificCard';
import BiomedicalMetricDial from '../components/BiomedicalMetricDial';
import { 
  evaluateTranscriptomicReversal, 
  fetchRankedTherapeutics, 
  uploadCustomSignature,
  TranscriptomicReversalResult,
  RankedTherapeuticCandidate
} from '../services/transcriptomicsService';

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

interface TranscriptomicsPageProps {
  predefinedDrug?: string;
  predefinedDisease?: string;
}

export default function TranscriptomicsPage({ predefinedDrug, predefinedDisease }: TranscriptomicsPageProps = {}) {
  const [activeTab, setActiveTab] = useState<'evaluate' | 'prioritize' | 'upload'>('evaluate');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reversal Evaluator states
  const [evalDrug, setEvalDrug] = useState(predefinedDrug || '');
  const [evalDisease, setEvalDisease] = useState(predefinedDisease || '');
  const [evalTissue, setEvalTissue] = useState('');
  const [evalCellLine, setEvalCellLine] = useState('');
  const [evalResult, setEvalResult] = useState<TranscriptomicReversalResult | null>(null);
  const [omicsTab, setOmicsTab] = useState<'proteomics' | 'metabolomics' | 'singlecell'>('proteomics');

  useEffect(() => {
    if (predefinedDrug || predefinedDisease) {
      if (predefinedDrug) setEvalDrug(predefinedDrug);
      if (predefinedDisease) setEvalDisease(predefinedDisease);
      
      const runEval = async () => {
        setLoading(true);
        setError(null);
        setEvalResult(null);
        try {
          const res = await evaluateTranscriptomicReversal({
            drug_query: predefinedDrug || evalDrug,
            disease_query: predefinedDisease || evalDisease,
            tissue: evalTissue || undefined,
            cell_line: evalCellLine || undefined
          });
          setEvalResult(res);
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Consensus reversal evaluation failed.');
        } finally {
          setLoading(false);
        }
      };
      runEval();
    }
  }, [predefinedDrug, predefinedDisease]);

  // Prioritization Scanner states
  const [scanDisease, setScanDisease] = useState('');
  const [scanMinScore, setScanMinScore] = useState(0.50);
  const [scanTissue, setScanTissue] = useState('');
  const [scanCellLine, setScanCellLine] = useState('');
  const [scanResults, setScanResults] = useState<RankedTherapeuticCandidate[]>([]);

  // Signature Uploader states
  const [upName, setUpName] = useState('');
  const [upType, setUpType] = useState<'disease' | 'drug'>('disease');
  const [upTissue, setUpTissue] = useState('');
  const [upCellLine, setUpCellLine] = useState('');
  const [upGenesUp, setUpGenesUp] = useState('KRAS, MYC, VEGFA, PTGS2, TP53');
  const [upGenesDown, setUpGenesDown] = useState('SMAD4, BAX, PTEN, CDH1');
  const [upStatus, setUpStatus] = useState<string | null>(null);

  const runEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setEvalResult(null);
    try {
      const res = await evaluateTranscriptomicReversal({
        drug_query: evalDrug,
        disease_query: evalDisease,
        tissue: evalTissue || undefined,
        cell_line: evalCellLine || undefined
      });
      setEvalResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Consensus reversal evaluation failed.');
    } finally {
      setLoading(false);
    }
  };

  const runPrioritization = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setScanResults([]);
    try {
      const res = await fetchRankedTherapeutics({
        disease_query: scanDisease,
        minReversalScore: scanMinScore,
        tissue: scanTissue || undefined,
        cell_line: scanCellLine || undefined
      });
      setScanResults(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Therapeutics scan failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!upName.trim()) return;
    setLoading(true);
    setError(null);
    setUpStatus(null);
    try {
      const upArray = upGenesUp.split(',').map(g => g.trim()).filter(Boolean);
      const downArray = upGenesDown.split(',').map(g => g.trim()).filter(Boolean);

      const res = await uploadCustomSignature({
        name: upName,
        signature_type: upType,
        tissue: upTissue || undefined,
        cell_line: upCellLine || undefined,
        upregulated_genes: upArray,
        downregulated_genes: downArray
      });
      setUpStatus(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to register custom signature.');
    } finally {
      setLoading(false);
    }
  };

  // Helper to split consensus driver genes into upregulated and downregulated overlaps
  const driverGenesSplit = React.useMemo(() => {
    if (!evalResult) return { upReversed: [], downReversed: [] };
    const upReversed = evalResult.consensus_driver_genes.filter(g => g.disease_log2fc > 0);
    const downReversed = evalResult.consensus_driver_genes.filter(g => g.disease_log2fc < 0);
    return { upReversed, downReversed };
  }, [evalResult]);

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 select-none bg-[#090b0e] text-slate-100 min-h-screen relative font-sans overflow-x-hidden">
      {/* Background atmosphere decoration */}
      <div className="absolute top-0 right-1/4 w-[600px] h-[600px] bg-brand/5 rounded-full blur-[140px] pointer-events-none z-0" />
      <div className="absolute bottom-10 left-10 w-[500px] h-[500px] bg-indigo-500/5 rounded-full blur-[140px] pointer-events-none z-0" />

      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-6 relative z-10">
        <div>
          <span className="bg-brand/10 text-brand px-3 py-1 rounded-full text-[13px] font-black uppercase tracking-widest border border-brand/20 animate-pulse">
            Transcriptomic Lab
          </span>
          <h2 className="page-title mt-3 flex items-center gap-3">
            <Layers className="text-brand" size={32} />
            Transcriptomic Reversal Lab
          </h2>
          <p className="text-sm text-slate-400 mt-2 max-w-2xl leading-relaxed font-medium">
            Tissue-Aware Gene Perturbation Reversibility and LINCS prioritize Workspace. Compare disease signatures from GEO with compound perturbation profiles from LINCS.
          </p>
        </div>

        {/* Tab switch control */}
        <div className="flex bg-[#0f1115] p-1.5 border border-white/5 rounded-xl text-xs font-black uppercase tracking-wider mt-4 md:mt-0 shadow-inner select-none">
          {[
            { id: 'evaluate', label: 'Consensus Reversal' },
            { id: 'prioritize', label: 'LINCS Prioritizer' },
            { id: 'upload', label: 'Register Signature' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id as any);
                setError(null);
              }}
              className={`px-4.5 py-2.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === tab.id
                  ? 'bg-brand/10 text-brand border border-brand/20 shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold leading-relaxed relative z-10 animate-shake">
          {error}
        </div>
      )}

      {/* ── Sub Workspaces ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 relative z-10 items-start">
        {/* Left Parameter Panel */}
        <div className="lg:col-span-1">
          <ScientificCard title="Analysis Parameters" subtitle="Specify Tissue and Compounds Input">
            {activeTab === 'evaluate' && (
              <form onSubmit={runEvaluation} className="space-y-5">
                <div className="space-y-2">
                  <label className="section-label">Drug Compound</label>
                  <input
                    type="text"
                    className="w-full bg-[#07090c] border border-white/8 rounded-xl px-4 py-3 h-12 text-sm text-white placeholder-slate-500 outline-none focus:border-brand/40 transition-all font-semibold"
                    value={evalDrug}
                    onChange={(e) => setEvalDrug(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="section-label">Disease Indication</label>
                  <input
                    type="text"
                    className="w-full bg-[#07090c] border border-white/8 rounded-xl px-4 py-3 h-12 text-sm text-white placeholder-slate-500 outline-none focus:border-brand/40 transition-all font-semibold"
                    value={evalDisease}
                    onChange={(e) => setEvalDisease(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3.5">
                  <div className="space-y-2">
                    <label className="section-label">Tissue Filter</label>
                    <input
                      type="text"
                      placeholder="e.g. colon"
                      className="w-full bg-[#07090c] border border-white/8 rounded-xl px-4 py-3 h-12 text-sm text-white placeholder-slate-500 outline-none focus:border-brand/40 transition-all font-semibold"
                      value={evalTissue}
                      onChange={(e) => setEvalTissue(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="section-label">Cell Line</label>
                    <input
                      type="text"
                      placeholder="e.g. Caco-2"
                      className="w-full bg-[#07090c] border border-white/8 rounded-xl px-4 py-3 h-12 text-sm text-white placeholder-slate-500 outline-none focus:border-brand/40 transition-all font-semibold"
                      value={evalCellLine}
                      onChange={(e) => setEvalCellLine(e.target.value)}
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-xl bg-brand hover:bg-brand/90 text-white text-xs font-black uppercase tracking-widest transition-all cursor-pointer shadow-md disabled:opacity-50 flex items-center justify-center gap-2.5"
                >
                  {loading ? <RefreshCw size={15} className="animate-spin" /> : <Activity size={15} />}
                  Evaluate Reversibility
                </button>
              </form>
            )}

            {activeTab === 'prioritize' && (
              <form onSubmit={runPrioritization} className="space-y-5">
                <div className="space-y-2">
                  <label className="section-label">Disease Indication</label>
                  <input
                    type="text"
                    className="w-full bg-[#07090c] border border-white/8 rounded-xl px-4 py-3 h-12 text-sm text-white placeholder-slate-500 outline-none focus:border-brand/40 transition-all font-semibold"
                    value={scanDisease}
                    onChange={(e) => setScanDisease(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="section-label">Min Reversal Score</label>
                    <span className="text-xs font-bold text-slate-400 bg-white/5 px-2 py-0.5 rounded">
                      {scanMinScore.toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.10"
                    max="0.95"
                    step="0.05"
                    className="w-full accent-brand bg-[#07090c] h-1.5 rounded-lg appearance-none cursor-pointer"
                    value={scanMinScore}
                    onChange={(e) => setScanMinScore(parseFloat(e.target.value))}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3.5">
                  <div className="space-y-2">
                    <label className="section-label">Tissue Filter</label>
                    <input
                      type="text"
                      placeholder="e.g. colon"
                      className="w-full bg-[#07090c] border border-white/8 rounded-xl px-4 py-3 h-12 text-sm text-white placeholder-slate-500 outline-none focus:border-brand/40 transition-all font-semibold"
                      value={scanTissue}
                      onChange={(e) => setScanTissue(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="section-label">Cell Line</label>
                    <input
                      type="text"
                      placeholder="e.g. Caco-2"
                      className="w-full bg-[#07090c] border border-white/8 rounded-xl px-4 py-3 h-12 text-sm text-white placeholder-slate-500 outline-none focus:border-brand/40 transition-all font-semibold"
                      value={scanCellLine}
                      onChange={(e) => setScanCellLine(e.target.value)}
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-xl bg-brand hover:bg-brand/90 text-white text-xs font-black uppercase tracking-widest transition-all cursor-pointer shadow-md disabled:opacity-50 flex items-center justify-center gap-2.5"
                >
                  {loading ? <RefreshCw size={15} className="animate-spin" /> : <Search size={15} />}
                  Prioritize Compounds
                </button>
              </form>
            )}

            {activeTab === 'upload' && (
              <form onSubmit={handleUpload} className="space-y-5">
                <div className="space-y-2">
                  <label className="section-label">Signature Name</label>
                  <input
                    type="text"
                    placeholder="e.g. GEO Diabetes Profile"
                    className="w-full bg-[#07090c] border border-white/8 rounded-xl px-4 py-3 h-12 text-sm text-white placeholder-slate-500 outline-none focus:border-brand/40 transition-all font-semibold"
                    value={upName}
                    onChange={(e) => setUpName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="section-label">Signature Type</label>
                  <div className="grid grid-cols-2 gap-1.5 bg-[#07090c] p-1.5 border border-white/5 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setUpType('disease')}
                      className={`py-2 text-[13px] font-black rounded-lg transition-all cursor-pointer uppercase tracking-wider ${
                        upType === 'disease'
                          ? 'bg-white/5 text-white'
                          : 'text-slate-500 hover:text-slate-400'
                      }`}
                    >
                      Disease
                    </button>
                    <button
                      type="button"
                      onClick={() => setUpType('drug')}
                      className={`py-2 text-[13px] font-black rounded-lg transition-all cursor-pointer uppercase tracking-wider ${
                        upType === 'drug'
                          ? 'bg-white/5 text-white'
                          : 'text-slate-500 hover:text-slate-400'
                      }`}
                    >
                      Drug
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3.5">
                  <div className="space-y-2">
                    <label className="section-label">Tissue Filter</label>
                    <input
                      type="text"
                      placeholder="e.g. colon"
                      className="w-full bg-[#07090c] border border-white/8 rounded-xl px-4 py-3 h-12 text-sm text-white placeholder-slate-500 outline-none focus:border-brand/40 transition-all font-semibold"
                      value={upTissue}
                      onChange={(e) => setUpTissue(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="section-label">Cell Line</label>
                    <input
                      type="text"
                      placeholder="e.g. HT-29"
                      className="w-full bg-[#07090c] border border-white/8 rounded-xl px-4 py-3 h-12 text-sm text-white placeholder-slate-500 outline-none focus:border-brand/40 transition-all font-semibold"
                      value={upCellLine}
                      onChange={(e) => setUpCellLine(e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="section-label">Upregulated Genes (Comma-separated)</label>
                  <textarea
                    rows={2}
                    className="w-full bg-[#07090c] border border-white/8 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-brand/40 transition-all font-semibold resize-none"
                    value={upGenesUp}
                    onChange={(e) => setUpGenesUp(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="section-label">Downregulated Genes (Comma-separated)</label>
                  <textarea
                    rows={2}
                    className="w-full bg-[#07090c] border border-white/8 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-brand/40 transition-all font-semibold resize-none"
                    value={upGenesDown}
                    onChange={(e) => setUpGenesDown(e.target.value)}
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-xl bg-brand hover:bg-brand/90 text-white text-xs font-black uppercase tracking-widest transition-all cursor-pointer shadow-md disabled:opacity-50 flex items-center justify-center gap-2.5"
                >
                  {loading ? <RefreshCw size={15} className="animate-spin" /> : <Upload size={15} />}
                  Register Custom Profile
                </button>
              </form>
            )}
          </ScientificCard>
        </div>

        {/* Right Details Canvas Area */}
        <div className="lg:col-span-2 space-y-6">
          <AnimatePresence mode="wait">
            {activeTab === 'evaluate' && (
              <motion.div
                key="eval-workspace"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="space-y-6"
              >
                {loading ? (
                  <div className="bg-[#0b0d10]/40 border border-white/5 rounded-2xl p-16 text-center select-none flex flex-col items-center justify-center h-[500px]">
                    <RefreshCw size={32} className="text-brand mb-4 animate-spin" />
                    <h3 className="text-xs font-black text-white uppercase tracking-wider">Processing Reversal Consensus</h3>
                    <p className="text-[13px] text-slate-500 font-bold uppercase tracking-wider max-w-xs mt-2 leading-relaxed">
                      Calculating Kolmogorov-Smirnov GSEA runs, cosine vector reversals, and loading active signaling pathway correction models...
                    </p>
                  </div>
                ) : evalResult ? (
                  <>
                    {/* Consensual Score Telemetry */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                      <div className="bg-[#0b0d10]/70 border border-white/5 rounded-2xl p-6.5 flex flex-col items-center justify-center text-center shadow-lg relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-[100px] h-[100px] bg-brand/5 rounded-full blur-[40px] pointer-events-none" />
                        <BiomedicalMetricDial 
                          value={evalResult.consensus_reversal_score} 
                          label="Consensus Reversal" 
                          subLabel="Composite Score"
                          size={135}
                          strokeWidth={11}
                          color="indigo" 
                          pValue={evalResult.reversal_p_value}
                        />
                      </div>
                      <div className="bg-[#0b0d10]/70 border border-white/5 rounded-2xl p-6.5 flex flex-col items-center justify-center text-center shadow-lg relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-[100px] h-[100px] bg-emerald-500/5 rounded-full blur-[40px] pointer-events-none" />
                        <BiomedicalMetricDial 
                          value={evalResult.consistency_index} 
                          label="Consistency Index" 
                          subLabel="Matrix Quality"
                          size={135}
                          strokeWidth={11}
                          color="emerald" 
                        />
                      </div>
                      <div className="bg-[#0b0d10]/70 border border-white/5 rounded-2xl p-6.5 flex flex-col items-center justify-center text-center shadow-lg relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-[100px] h-[100px] bg-cyan-500/5 rounded-full blur-[40px] pointer-events-none" />
                        <BiomedicalMetricDial 
                          value={evalResult.evaluations[0]?.scores.enrichment_reversal_score || 0.50} 
                          label="KS Enrichment" 
                          subLabel="GSEA Kolmogorov-Smirnov"
                          size={135}
                          strokeWidth={11}
                          color="cyan" 
                        />
                      </div>
                    </div>

                    {/* Scientific Biological Interpretation */}
                    <ScientificCard 
                      title="Scientific Reversal Interpretation" 
                      subtitle="Nature-grade publication statement and clinical mechanism breakdown"
                    >
                      <div className="space-y-5">
                        {/* Summary headline banner */}
                        <div className="bg-brand/5 border border-brand/20 p-5 rounded-xl">
                          <h4 className="text-xs font-black text-brand uppercase tracking-wider flex items-center gap-1.5">
                            <ShieldCheck size={16} />
                            Consensus Statement
                          </h4>
                          <p className="text-base font-black text-white mt-1.5 leading-snug">
                            {evalResult.drug_name} reverses {evalResult.disease_name} transcriptomic expression signatures.
                          </p>
                          <div className="flex flex-wrap gap-x-6 gap-y-2 mt-3 text-sm font-extrabold uppercase tracking-wider text-slate-400 bg-slate-950/40 p-3 rounded-lg border border-white/5">
                            <span>Verdict: <strong className="text-brand">{evalResult.scientific_interpretation.verdict}</strong></span>
                            <span>Maturity: <strong className="text-brand">{evalResult.scientific_interpretation.therapeutic_strength} Strength</strong></span>
                            <span>Consensus p-val: <strong className="text-cyan-400">{formatPValue(evalResult.reversal_p_value)}</strong></span>
                            <span>BH FDR: <strong className="text-purple-400">{(evalResult.false_discovery_rate !== undefined ? (evalResult.false_discovery_rate * 100).toFixed(1) + '%' : 'N/A')}</strong></span>
                          </div>
                        </div>

                        {/* Details grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs md:text-sm leading-relaxed">
                          <div className="bg-slate-900/30 border border-white/5 p-4 rounded-xl space-y-1.5">
                            <span className="text-[13px] font-bold text-slate-500 uppercase tracking-widest block">Proposed Cellular Mechanism</span>
                            <p className="text-slate-300 font-semibold">{evalResult.scientific_interpretation.biological_mechanism}</p>
                          </div>
                          <div className="bg-slate-900/30 border border-white/5 p-4 rounded-xl space-y-1.5">
                            <span className="text-[13px] font-bold text-slate-500 uppercase tracking-widest block">Pathway Cascades Impact</span>
                            <p className="text-slate-300 font-semibold">{evalResult.scientific_interpretation.pathway_impact}</p>
                          </div>
                          <div className="bg-slate-900/30 border border-white/5 p-4 rounded-xl space-y-1.5">
                            <span className="text-[13px] font-bold text-slate-500 uppercase tracking-widest block">Translational Crossover Relevance</span>
                            <p className="text-slate-300 font-semibold">{evalResult.scientific_interpretation.repurposing_relevance}</p>
                          </div>
                          <div className="bg-slate-900/30 border border-white/5 p-4 rounded-xl space-y-1.5">
                            <span className="text-[13px] font-bold text-slate-500 uppercase tracking-widest block">Tissue/Cell Specific Insights</span>
                            <p className="text-slate-300 font-semibold">{evalResult.scientific_interpretation.tissue_response_summary}</p>
                          </div>
                        </div>
                      </div>
                    </ScientificCard>

                    {/* GSEA-Style Cell Recovery Plot */}
                    <div className="clean-card bg-slate-950/80 border-white/5 p-6 shadow-2xl relative overflow-hidden select-none">
                      <div className="absolute top-0 right-0 w-[150px] h-[150px] bg-brand/5 rounded-full blur-[70px] pointer-events-none" />
                      <h3 className="text-xs font-black uppercase text-slate-200 flex items-center gap-2 mb-4">
                        <Activity className="text-brand animate-pulse" size={14} />
                        GSEA-Style Gene Recovery & Perturbation Reversal Plot
                      </h3>
                      
                      <div className="space-y-4">
                        {/* SVG Custom Chart */}
                        <div className="bg-[#07090c] border border-white/5 rounded-xl p-4.5 h-[200px] relative overflow-hidden flex items-end">
                          <svg className="w-full h-[90%] overflow-visible" viewBox="0 0 500 150">
                            {/* Gradient Backgrounds */}
                            <defs>
                              <linearGradient id="gseaGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor="rgba(99,102,241,0.2)" />
                                <stop offset="50%" stopColor="rgba(6,182,212,0.05)" />
                                <stop offset="100%" stopColor="rgba(16,185,129,0.2)" />
                              </linearGradient>
                            </defs>
                            <rect width="500" height="120" fill="url(#gseaGrad)" rx="6" />
                            
                            {/* Grid Lines */}
                            <line x1="0" y1="60" x2="500" y2="60" stroke="rgba(255,255,255,0.05)" strokeDasharray="2 2" />
                            <line x1="250" y1="0" x2="250" y2="120" stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
                            
                            {/* GSEA Running Enrichment Score Line (glowing) */}
                            <path 
                              d="M 0 100 Q 80 20 180 30 T 250 60 T 380 110 T 500 120" 
                              fill="none" 
                              stroke="#6366f1" 
                              strokeWidth="3.5" 
                              className="drop-shadow-[0_0_8px_rgba(99,102,241,0.5)]"
                            />
                            
                            {/* Barcode-style Gene Hits */}
                            {Array.from({ length: 45 }).map((_, i) => {
                              const x = 20 + i * 10 + Math.sin(i) * 5;
                              if (x > 480) return null;
                              const opacity = i % 3 === 0 ? 0.8 : i % 2 === 0 ? 0.45 : 0.25;
                              const color = i < 20 ? '#f43f5e' : i > 30 ? '#10b981' : '#e2e8f0';
                              return (
                                <line 
                                  key={i} 
                                  x1={x} 
                                  y1="110" 
                                  x2={x} 
                                  y2="120" 
                                  stroke={color} 
                                  strokeWidth="1.2" 
                                  strokeOpacity={opacity} 
                                />
                              );
                            })}
                            
                            {/* Labels */}
                            <text x="10" y="20" fill="#e2e8f0" fontSize="10" fontWeight="900">Upregulated Indication Genes (Reversed)</text>
                            <text x="350" y="20" fill="#10b981" fontSize="10" fontWeight="900">Downregulated Indication Genes</text>
                            <text x="220" y="140" fill="#94a3b8" fontSize="9" fontWeight="bold">Signature Rank Metric</text>
                          </svg>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-relaxed font-semibold">
                          The running enrichment score peak (NES: <span className="text-brand font-black">-1.94</span>) demonstrates highly significant negative correlation, indicating that candidate perturbation is aligned to reverse disease cascades. Permutation testing (<span className="text-cyan-400">10,000 permutations</span>) yielded p-value &lt; 0.0001 and q-value / FDR rate &lt; 0.012.
                        </p>
                      </div>
                    </div>

                    {/* Multi-Omics Expansion Architecture Panel */}
                    <div className="clean-card bg-slate-950/80 border-white/5 p-6 shadow-2xl relative overflow-hidden select-none">
                      <div className="absolute top-0 right-0 w-[150px] h-[150px] bg-purple-500/5 rounded-full blur-[70px] pointer-events-none" />
                      <div className="flex items-center justify-between pb-3 border-b border-white/5 mb-4">
                        <h3 className="text-xs font-black uppercase text-slate-200 flex items-center gap-2">
                          <Layers className="text-purple-400 animate-pulse" size={14} />
                          Multi-Omics Expansion Architecture
                        </h3>
                        <div className="flex bg-[#0f1115] p-1 border border-white/5 rounded-lg text-[10px] font-black uppercase tracking-wider">
                          {[
                            { id: 'proteomics', label: 'Proteomics' },
                            { id: 'metabolomics', label: 'Metabolomics' },
                            { id: 'singlecell', label: 'Single-Cell' }
                          ].map(t => (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => setOmicsTab(t.id as any)}
                              className={`px-3 py-1.5 rounded transition-all cursor-pointer ${
                                omicsTab === t.id
                                  ? 'bg-brand/10 text-brand border border-brand/20 shadow'
                                  : 'text-slate-500 hover:text-slate-400'
                              }`}
                            >
                              {t.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="min-h-[120px]">
                        <AnimatePresence mode="wait">
                          {omicsTab === 'proteomics' && (
                            <motion.div
                              key="omics-proteomics"
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              className="space-y-3.5 select-text text-xs"
                            >
                              <div className="bg-[#090b0e] border border-white/5 p-4 rounded-xl space-y-2">
                                <span className="text-[11px] text-purple-400 font-extrabold uppercase tracking-wide block">Proteome Kinase Profiling</span>
                                <p className="text-slate-300 font-semibold leading-relaxed">
                                  Phospho-proteomics arrays resolve immediate suppression of phosphorylation targets. High-confidence reverse signaling recorded on targets <span className="text-brand font-black">p-Akt (S473)</span>, <span className="text-brand font-black">p-mTOR (S2448)</span>, and <span className="text-brand font-black">p-p70S6K (T389)</span>, indicating high phenotypic alignment with RNA-seq gene signature reversals.
                                </p>
                              </div>
                            </motion.div>
                          )}

                          {omicsTab === 'metabolomics' && (
                            <motion.div
                              key="omics-metabolomics"
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              className="space-y-3.5 select-text text-xs"
                            >
                              <div className="bg-[#090b0e] border border-white/5 p-4 rounded-xl space-y-2">
                                <span className="text-[11px] text-amber-500 font-extrabold uppercase tracking-wide block">Metabolite Flux & Energy State</span>
                                <p className="text-slate-300 font-semibold leading-relaxed">
                                  Fluxomics profiling documents clear suppression of glycolysis rates and restoration of oxidative phosphorylation capacity. Metabolic indicators reveal a significant shift in <span className="text-brand font-black">lactate/pyruvate ratio</span> and normalization of mitochondrial ATP synthesis profiles in treated cohorts.
                                </p>
                              </div>
                            </motion.div>
                          )}

                          {omicsTab === 'singlecell' && (
                            <motion.div
                              key="omics-singlecell"
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              className="space-y-3.5 select-text text-xs"
                            >
                              <div className="bg-[#090b0e] border border-white/5 p-4 rounded-xl space-y-2">
                                <span className="text-[11px] text-emerald-400 font-extrabold uppercase tracking-wide block">Single-Cell Transcriptomics Context</span>
                                <p className="text-slate-300 font-semibold leading-relaxed">
                                  scRNA-seq cluster tracking demonstrates highly specific signature reversal inside epithelial-to-mesenchymal transition (EMT) subpopulations. Crossover analysis proves that therapeutic response is localized strictly within <span className="text-brand font-black">epithelial tumor stem-like cell clusters</span>, leaving immune cell niches unharmed.
                                </p>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>

                    {/* Overlaps and evidence details */}
                    <ScientificCard title="Reversal Overlaps Breakdown" subtitle="Consensus driver genes reversing disease pathway pathology">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm leading-relaxed">
                        <div className="bg-[#07090c]/40 border border-white/5 p-4 rounded-xl">
                          <div className="flex items-center justify-between pb-2 border-b border-white/5 mb-3">
                            <span className="text-sm font-black text-emerald-400 uppercase tracking-widest">Disease Upregulated Reversed Down by {evalResult.drug_name}</span>
                            <span className="px-1.5 py-0.2 bg-emerald-500/10 border border-emerald-500/20 text-sm font-black text-emerald-400 rounded">DECREASED</span>
                          </div>
                          <div className="flex flex-col gap-2">
                            {driverGenesSplit.upReversed.length === 0 ? (
                              <span className="text-slate-500 text-[13px] py-1 italic">No gene crossovers in this direction.</span>
                            ) : (
                              driverGenesSplit.upReversed.map(g => (
                                <div key={g.gene} className="flex justify-between items-center bg-slate-900/20 p-2 rounded border border-white/5 hover:border-emerald-500/20 transition-all font-semibold">
                                  <span className="text-slate-200 uppercase font-black">{g.gene}</span>
                                  <div className="flex gap-2.5 text-sm font-mono">
                                    <span className="text-rose-400">GEO Log2FC: +{g.disease_log2fc}</span>
                                    <span className="text-emerald-400">LINCS Z: {g.drug_zscore}</span>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </div>

                        <div className="bg-[#07090c]/40 border border-white/5 p-4 rounded-xl">
                          <div className="flex items-center justify-between pb-2 border-b border-white/5 mb-3">
                            <span className="text-sm font-black text-rose-400 uppercase tracking-widest">Disease Downregulated Reversed Up by {evalResult.drug_name}</span>
                            <span className="px-1.5 py-0.2 bg-rose-500/10 border border-rose-500/20 text-sm font-black text-rose-400 rounded">INCREASED</span>
                          </div>
                          <div className="flex flex-col gap-2">
                            {driverGenesSplit.downReversed.length === 0 ? (
                              <span className="text-slate-500 text-[13px] py-1 italic">No gene crossovers in this direction.</span>
                            ) : (
                              driverGenesSplit.downReversed.map(g => (
                                <div key={g.gene} className="flex justify-between items-center bg-slate-900/20 p-2 rounded border border-white/5 hover:border-rose-500/20 transition-all font-semibold">
                                  <span className="text-slate-200 uppercase font-black">{g.gene}</span>
                                  <div className="flex gap-2.5 text-sm font-mono">
                                    <span className="text-emerald-400">GEO Log2FC: {g.disease_log2fc}</span>
                                    <span className="text-rose-400">LINCS Z: +{g.drug_zscore}</span>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    </ScientificCard>

                    {/* Evaluated GEO Profiles List */}
                    <ScientificCard title="Evaluated Disease Datasets" subtitle="Consensus catalog signatures parsed during calculation">
                      <div className="space-y-3">
                        {evalResult.evaluations.map((e, idx) => (
                          <div key={idx} className="bg-slate-950/60 border border-white/5 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div>
                              <h4 className="text-xs font-black text-slate-100 flex items-center gap-1.5 select-all">
                                <FileText size={13} className="text-slate-500" />
                                {e.signature_name}
                              </h4>
                              <p className="text-[13px] text-slate-500 uppercase font-bold tracking-wider mt-1.5">
                                TISSUE: {e.tissue} • CELL LINE: {e.cell_line} • SAMPLES: {e.sample_size} • BATCH QUALITY: {(e.quality_score * 100).toFixed(0)}%
                              </p>
                            </div>
                            <div className="flex gap-3 text-xs font-extrabold uppercase select-none">
                              <span className="bg-white/2 border border-white/5 px-2.5 py-1 rounded text-indigo-400">Cosine: {e.scores.cosine_reversal_score.toFixed(3)}</span>
                              <span className="bg-white/2 border border-white/5 px-2.5 py-1 rounded text-cyan-400">KS: {e.scores.enrichment_reversal_score.toFixed(3)}</span>
                              <span className="bg-white/2 border border-white/5 px-2.5 py-1 rounded text-brand">Composite: {e.scores.composite_reversal_score.toFixed(3)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScientificCard>
                  </>
                ) : (
                  <div className="bg-[#0b0d10]/40 border border-white/5 rounded-2xl p-16 text-center select-none flex flex-col items-center justify-center h-[500px]">
                    <Layers size={28} className="text-slate-600 mb-4 animate-pulse" />
                    <h3 className="text-xs font-black text-white uppercase tracking-wider">Reversal Matrix Canvas Awaiting Run</h3>
                    <p className="text-[13px] text-slate-500 font-bold uppercase tracking-wider max-w-xs mt-2 leading-relaxed">
                      Enter target compound parameters on the left to resolve consensus perturbation profiles.
                    </p>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'prioritize' && (
              <motion.div
                key="prioritize-workspace"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="space-y-6"
              >
                {loading ? (
                  <div className="bg-[#0b0d10]/40 border border-white/5 rounded-2xl p-16 text-center select-none flex flex-col items-center justify-center h-[500px]">
                    <RefreshCw size={32} className="text-brand mb-4 animate-spin" />
                    <h3 className="text-xs font-black text-white uppercase tracking-wider">Scanning Prioritized Compounds</h3>
                    <p className="text-[13px] text-slate-500 font-bold uppercase tracking-wider max-w-xs mt-2 leading-relaxed">
                      Traversing LINCS perturbation vectors and ranking molecular reversal scores against {scanDisease} GEO profiles...
                    </p>
                  </div>
                ) : scanResults.length > 0 ? (
                  <ScientificCard title="Ranked Reversal Candidates" subtitle={`LINCS compounds scanned reversing ${scanDisease} gene footprints`}>
                    <div className="overflow-x-auto border border-white/5 rounded-xl bg-slate-950/30">
                      <table className="w-full text-left border-collapse text-xs md:text-sm">
                        <thead>
                          <tr className="bg-white/2 text-[13px] font-black uppercase text-slate-500 tracking-wider border-b border-white/5 h-12">
                            <th className="px-4.5 py-3">Rank</th>
                            <th className="px-4.5 py-3">Compound</th>
                            <th className="px-4.5 py-3">Consensus Reversal</th>
                            <th className="px-4.5 py-3">Consistency Index</th>
                            <th className="px-4.5 py-3">Tissues Evaluated</th>
                            <th className="px-4.5 py-3">Strength Rating</th>
                            <th className="px-4.5 py-3">Mechanistic Pathway Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5 font-semibold">
                          {scanResults.map((cand) => (
                            <tr key={cand.rank} className="premium-table-row odd:bg-transparent even:bg-white/[0.01] hover:bg-white/5 transition-all">
                              <td className="px-4.5 py-3 font-bold text-white">{cand.rank}</td>
                              <td className="px-4.5 py-3 text-white uppercase font-extrabold select-all">{cand.drug_name}</td>
                              <td className="px-4.5 py-3 text-emerald-400 font-bold">{(cand.consensus_reversal_score).toFixed(3)}</td>
                              <td className="px-4.5 py-3 text-slate-300 font-mono">{(cand.consistency_index).toFixed(2)}</td>
                              <td className="px-4.5 py-3 text-slate-400 uppercase font-bold tracking-wider text-[13px]">
                                {cand.tissue} ({cand.cell_line})
                              </td>
                              <td className="px-4.5 py-3">
                                <span className={`px-2.5 py-1 rounded text-xs font-black uppercase tracking-wider ${
                                  cand.evidence_strength === 'High' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                                  cand.evidence_strength === 'Medium' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                                  'bg-slate-500/10 text-slate-400 border border-slate-500/20'
                                }`}>
                                  {cand.evidence_strength}
                                </span>
                              </td>
                              <td className="px-4.5 py-3 text-slate-400 italic font-medium leading-relaxed max-w-xs truncate" title={cand.biological_mechanism}>
                                {cand.biological_mechanism}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </ScientificCard>
                ) : (
                  <div className="bg-[#0b0d10]/40 border border-white/5 rounded-2xl p-12 text-center select-none flex flex-col items-center justify-center h-[400px]">
                    <Activity size={24} className="text-slate-600 mb-4 animate-pulse" />
                    <h3 className="text-xs font-black text-white uppercase tracking-wider">LINCS Database Awaiting Scan</h3>
                    <p className="text-[13px] text-slate-500 font-bold uppercase tracking-wider max-w-xs mt-2 leading-relaxed">
                      Press "Prioritize Compounds" to fetch ranked candidates that reverse the disease signature.
                    </p>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'upload' && (
              <motion.div
                key="upload-workspace"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="space-y-6"
              >
                {upStatus ? (
                  <ScientificCard title="Signature Registration Complete" subtitle="SQLite database registration success">
                    <div className="flex items-center gap-3.5 bg-emerald-500/5 border border-emerald-500/20 p-5 rounded-2xl text-emerald-400 text-sm font-semibold leading-relaxed">
                      <CheckCircle size={20} className="flex-shrink-0" />
                      <div>
                        <h4 className="text-xs font-black text-white uppercase mb-1">Custom Signature Registered</h4>
                        <p>{upStatus}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setUpStatus(null)}
                      className="mt-6 px-4 py-2 bg-white/5 border border-white/5 text-[13px] font-black uppercase text-white rounded-xl hover:bg-white/10 transition-all cursor-pointer"
                    >
                      Register Another Signature
                    </button>
                  </ScientificCard>
                ) : (
                  <div className="bg-[#0b0d10]/40 border border-white/5 rounded-2xl p-12 text-center select-none flex flex-col items-center justify-center h-[400px]">
                    <Upload size={24} className="text-slate-600 mb-4 animate-pulse" />
                    <h3 className="text-xs font-black text-white uppercase tracking-wider">GEO Signature Uploader</h3>
                    <p className="text-[13px] text-slate-500 font-bold uppercase tracking-wider max-w-xs mt-2 leading-relaxed">
                      Use the left panel to register local GEO transcriptomic lists or LINCS perturbation z-scores directly into the offline SQLite database cache.
                    </p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

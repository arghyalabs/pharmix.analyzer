import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, RefreshCw, Cpu, Layers, GitBranch, AlertTriangle, ShieldCheck, 
  HelpCircle, ChevronRight, CheckCircle, Database, BookOpen, Target, Sparkles
} from 'lucide-react';
import ScientificCard from '../components/ScientificCard';
import { 
  searchPapers, 
  searchTargets, 
  searchMechanisms, 
  discoverDiseaseRelationships, 
  retrieveHiddenRelationships,
  fetchVectorDiagnostics,
  SemanticSearchResult,
  DiseaseRelationshipResult,
  HiddenRelationshipResult,
  VectorDiagnostics
} from '../services/vectorSearchService';

function LoadingSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      {[1, 2, 3].map((i) => (
        <div 
          key={i} 
          className="p-5 bg-slate-900/40 border border-white/5 rounded-2xl flex items-start gap-4 select-none relative overflow-hidden"
        >
          <div className="w-8 h-8 bg-white/5 rounded-lg flex-shrink-0" />
          <div className="flex-1 space-y-3 py-1">
            <div className="flex justify-between items-center">
              <div className="h-2 w-20 bg-white/10 rounded" />
              <div className="h-2.5 w-12 bg-white/10 rounded" />
            </div>
            <div className="h-3 w-2/3 bg-white/10 rounded mt-1.5" />
            <div className="space-y-2 mt-2.5">
              <div className="h-2 bg-white/5 rounded w-full" />
              <div className="h-2 bg-white/5 rounded w-5/6" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function SemanticSearchPage() {
  const [activeTab, setActiveTab] = useState<'search' | 'overlap' | 'hidden'>('search');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Diagnostics states
  const [diagnostics, setDiagnostics] = useState<VectorDiagnostics | null>(null);

  // Semantic Search states
  const [searchQuery, setSearchQuery] = useState('AMPK modulator');
  const [searchCategory, setSearchCategory] = useState<'papers' | 'targets' | 'pathways'>('papers');
  const [searchResults, setSearchResults] = useState<SemanticSearchResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [onlineIngest, setOnlineIngest] = useState(false);

  // Centroid overlap states
  const [overlapA, setOverlapA] = useState('Diabetes Mellitus');
  const [overlapB, setOverlapB] = useState('Colorectal Cancer');
  const [overlapResult, setOverlapResult] = useState<DiseaseRelationshipResult | null>(null);
  const [hasOverlapEvaluated, setHasOverlapEvaluated] = useState(false);

  // Hidden relationships states
  const [hiddenQuery, setHiddenQuery] = useState('AMPK regulation');
  const [hiddenResults, setHiddenResults] = useState<HiddenRelationshipResult[]>([]);
  const [hasHiddenDiscovered, setHasHiddenDiscovered] = useState(false);

  async function loadDiagnostics() {
    try {
      const stats = await fetchVectorDiagnostics();
      setDiagnostics(stats);
    } catch (err) {
      console.error("[Diagnostics Load Failure]", err);
    }
  }

  useEffect(() => {
    loadDiagnostics();
  }, []);

  const runSemanticSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setLoading(true);
    setError(null);
    setSearchResults([]);
    setHasSearched(false);
    try {
      let res: SemanticSearchResult[] = [];
      if (searchCategory === 'papers') {
        res = await searchPapers(searchQuery, 5, onlineIngest);
      } else if (searchCategory === 'targets') {
        res = await searchTargets(searchQuery, 5, onlineIngest);
      } else {
        res = await searchMechanisms(searchQuery, 5, onlineIngest);
      }
      setSearchResults(res);
      setHasSearched(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Semantic search failed.');
    } finally {
      setLoading(false);
      loadDiagnostics();
    }
  };

  const runCentroidOverlap = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overlapA.trim() || !overlapB.trim()) return;
    setLoading(true);
    setError(null);
    setOverlapResult(null);
    setHasOverlapEvaluated(false);
    try {
      const res = await discoverDiseaseRelationships(overlapA, overlapB);
      setOverlapResult(res);
      setHasOverlapEvaluated(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Disease centroid overlap evaluation failed.');
    } finally {
      setLoading(false);
    }
  };

  const runHiddenDiscovery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hiddenQuery.trim()) return;
    setLoading(true);
    setError(null);
    setHiddenResults([]);
    setHasHiddenDiscovered(false);
    try {
      const res = await retrieveHiddenRelationships(hiddenQuery);
      setHiddenResults(res);
      setHasHiddenDiscovered(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Hidden relationships discovery failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 select-none">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-6">
        <div>
          <h2 className="page-title">
            Semantic Vector Search
          </h2>
          <p className="text-xs text-slate-500 font-extrabold uppercase tracking-widest mt-2">
            Offline-First sentence Embeddings similarity and Centroid overlap discovery Workspace
          </p>
        </div>

        {/* Tab switcher */}
        <div className="flex gap-1.5 bg-[#0b0d10] p-1 border border-white/5 rounded-xl self-start md:self-auto">
          {[
            { id: 'search', label: 'Semantic Search' },
            { id: 'overlap', label: 'Centroid Overlaps' },
            { id: 'hidden', label: 'Hidden Pathways' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id as any);
                setError(null);
              }}
              className={`px-4.5 py-2.5 text-xs font-black rounded-lg transition-all cursor-pointer uppercase tracking-wider ${
                activeTab === tab.id
                  ? 'bg-white/5 text-white'
                  : 'text-slate-500 hover:text-slate-400'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold leading-relaxed">
          {error}
        </div>
      )}

      {/* ── Sub Workspaces ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Control Card */}
        <div className="lg:col-span-1 space-y-6">
          <ScientificCard title="Search Controls" subtitle="Configure Semantic Vector Parameters">
            {activeTab === 'search' && (
              <form onSubmit={runSemanticSearch} className="space-y-5">
                <div className="space-y-2">
                  <label className="section-label">Vector Index Category</label>
                  <div className="grid grid-cols-3 gap-1.5 bg-[#07090c] p-1.5 border border-white/5 rounded-xl">
                    {[
                      { id: 'papers', label: 'Papers' },
                      { id: 'targets', label: 'Targets' },
                      { id: 'pathways', label: 'Pathways' }
                    ].map(cat => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSearchCategory(cat.id as any)}
                        className={`py-2 text-[13px] font-black rounded-lg transition-all cursor-pointer uppercase tracking-wider ${
                          searchCategory === cat.id
                            ? 'bg-white/5 text-white'
                            : 'text-slate-500 hover:text-slate-400'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="section-label">Query Sentence</label>
                  <input
                    type="text"
                    className="w-full bg-[#07090c] border border-white/8 rounded-xl px-4 py-3 h-12 text-sm text-white placeholder-slate-500 outline-none focus:border-brand/40 transition-all font-semibold"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                
                {/* Real-time Online Google Scholar Ingestion Toggle */}
                <div className="flex flex-col gap-2.5 p-3.5 bg-[#0b0d10] border border-white/5 rounded-xl">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-slate-400 font-extrabold uppercase tracking-wider">Online Scholar Ingest</span>
                    <button
                      type="button"
                      onClick={() => setOnlineIngest(!onlineIngest)}
                      className={`w-9 h-5 rounded-full p-0.5 transition-colors cursor-pointer ${onlineIngest ? 'bg-brand' : 'bg-slate-900 border border-white/5'}`}
                    >
                      <div className={`w-3.8 h-3.8 rounded-full bg-white transition-transform ${onlineIngest ? 'translate-x-4' : 'translate-x-0'}`} />
                    </button>
                  </div>
                  <p className="text-[9.5px] text-slate-500 font-bold leading-normal uppercase">
                    {onlineIngest 
                      ? "[Active] Scrapes PubMed/bioRxiv in real-time, extracts targets & pathways, and indexes them in SQLite."
                      : "Searches the offline-first SQLite SciBERT vector cache only."
                    }
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-xl bg-brand hover:bg-brand/90 text-white text-xs font-black uppercase tracking-widest transition-all cursor-pointer shadow-md disabled:opacity-50 flex items-center justify-center gap-2.5"
                >
                  {loading ? <RefreshCw size={15} className="animate-spin" /> : <Search size={15} />}
                  Run Vector Search
                </button>
              </form>
            )}

            {activeTab === 'overlap' && (
              <form onSubmit={runCentroidOverlap} className="space-y-5">
                <div className="space-y-2">
                  <label className="section-label">Disease Indication A</label>
                  <input
                    type="text"
                    className="w-full bg-[#07090c] border border-white/8 rounded-xl px-4 py-3 h-12 text-sm text-white placeholder-slate-500 outline-none focus:border-brand/40 transition-all font-semibold"
                    value={overlapA}
                    onChange={(e) => setOverlapA(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="section-label">Disease Indication B</label>
                  <input
                    type="text"
                    className="w-full bg-[#07090c] border border-white/8 rounded-xl px-4 py-3 h-12 text-sm text-white placeholder-slate-500 outline-none focus:border-brand/40 transition-all font-semibold"
                    value={overlapB}
                    onChange={(e) => setOverlapB(e.target.value)}
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-xl bg-brand hover:bg-brand/90 text-white text-xs font-black uppercase tracking-widest transition-all cursor-pointer shadow-md disabled:opacity-50 flex items-center justify-center gap-2.5"
                >
                  {loading ? <RefreshCw size={15} className="animate-spin" /> : <Layers size={15} />}
                  Evaluate Overlap
                </button>
              </form>
            )}

            {activeTab === 'hidden' && (
              <form onSubmit={runHiddenDiscovery} className="space-y-5">
                <div className="space-y-2">
                  <label className="section-label">Query Phrase</label>
                  <input
                    type="text"
                    className="w-full bg-[#07090c] border border-white/8 rounded-xl px-4 py-3 h-12 text-sm text-white placeholder-slate-500 outline-none focus:border-brand/40 transition-all font-semibold"
                    value={hiddenQuery}
                    onChange={(e) => setHiddenQuery(e.target.value)}
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-xl bg-brand hover:bg-brand/90 text-white text-xs font-black uppercase tracking-widest transition-all cursor-pointer shadow-md disabled:opacity-50 flex items-center justify-center gap-2.5"
                >
                  {loading ? <RefreshCw size={15} className="animate-spin" /> : <GitBranch size={15} />}
                  Discover Pathways
                </button>
              </form>
            )}
          </ScientificCard>

          {/* Database Diagnostics HUD */}
          {diagnostics && (
            <div className="premium-card p-6">
              <span className="section-label border-b border-white/5 pb-2.5">
                Vector Storage diagnostics
              </span>
              <div className="grid grid-cols-2 gap-5 pt-1">
                <div>
                  <span className="text-[13px] font-black text-slate-500 block uppercase tracking-wider">Total Documents</span>
                  <span className="text-base font-black text-white mt-1 block">{diagnostics.total_documents}</span>
                </div>
                <div>
                  <span className="text-[13px] font-black text-slate-500 block uppercase tracking-wider">Dimensions</span>
                  <span className="text-base font-black text-white mt-1 block">{diagnostics.embedding_dimension}d</span>
                </div>
                <div>
                  <span className="text-[13px] font-black text-slate-500 block uppercase tracking-wider">Cache hit ratio</span>
                  <span className="text-base font-black text-white mt-1 block">{(diagnostics.cache_hit_ratio * 100).toFixed(0)}%</span>
                </div>
                <div>
                  <span className="text-[13px] font-black text-slate-500 block uppercase tracking-wider">SQLite Size</span>
                  <span className="text-base font-black text-white mt-1 block">{(diagnostics.sqlite_size_bytes / 1024 / 1024).toFixed(2)} MB</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Details Canvas Area */}
        <div className="lg:col-span-2 space-y-6">
          <AnimatePresence mode="wait">
            {activeTab === 'search' && (
              <motion.div
                key="search-workspace"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="space-y-4"
              >
                {loading ? (
                  onlineIngest ? (
                    <div className="space-y-5">
                      <div className="p-8 bg-[#0b0d10]/40 border border-brand/20 rounded-2xl text-center select-none flex flex-col items-center justify-center relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-brand via-cyan-500 to-brand animate-pulse" />
                        <RefreshCw className="animate-spin text-brand mb-4" size={32} />
                        <h3 className="text-sm font-black text-white uppercase tracking-widest animate-pulse">Running Scholar Ingestion Pipeline...</h3>
                        <p className="text-[11px] text-slate-500 font-extrabold uppercase mt-2.5 max-w-md leading-relaxed">
                          Scraping PubMed & preprint registries online &bull; Running BioNLP Entity extractor &bull; Vectorizing Targets, Pathways, and causal Mechanisms into SQLite store.
                        </p>
                      </div>
                      <LoadingSkeleton />
                    </div>
                  ) : (
                    <LoadingSkeleton />
                  )
                ) : searchResults.length > 0 ? (
                  searchResults.map((res, idx) => (
                    <div
                      key={idx}
                      className="p-6 bg-[#0b0d10]/70 border border-white/5 rounded-2xl flex items-start gap-5 select-none relative overflow-hidden"
                    >
                      <div className="p-2.5 bg-white/5 border border-white/5 text-slate-400 rounded-lg flex-shrink-0 flex items-center justify-center size-10">
                        {searchCategory === 'papers' ? <BookOpen size={18} /> :
                         searchCategory === 'targets' ? <Target size={18} /> : <Layers size={18} />}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-center">
                          <span className="text-[13px] font-black text-slate-500 uppercase tracking-widest">
                            ID: {res.entity_id}
                          </span>
                          <span className="text-[13px] font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded uppercase tracking-widest">
                            Sim: {(res.similarity || res.score || 0).toFixed(3)}
                          </span>
                        </div>
                        <h4 className="text-sm font-black text-white mt-2 uppercase leading-relaxed tracking-tight">
                          {res.metadata?.title || res.metadata?.canonical_name || res.entity_id}
                        </h4>
                        <p className="text-xs md:text-sm text-slate-300 leading-relaxed font-semibold mt-3">
                          {res.text}
                        </p>
                        
                        <div className="flex flex-wrap items-center gap-3 mt-4 pt-4 border-t border-white/5">
                          {/* PubMed Link if it has a PMID- prefix */}
                          {res.entity_id.startsWith('PMID-') && (
                            <a
                              href={`https://pubmed.ncbi.nlm.nih.gov/${res.entity_id.replace('PMID-', '')}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1 rounded bg-[#0a1420] border border-[#162a40] text-sky-400 font-extrabold uppercase text-xs tracking-wider hover:bg-sky-400 hover:text-black transition-all flex items-center gap-1 cursor-pointer"
                              title="View paper on PubMed"
                            >
                              PubMed: {res.entity_id} ↗
                            </a>
                          )}

                          {/* Direct DOI Badge or Crossref search fallback */}
                          {searchCategory === 'papers' && (
                            res.metadata?.doi ? (
                              <a
                                href={res.metadata.doi.startsWith('http') ? res.metadata.doi : `https://doi.org/${res.metadata.doi}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-1 rounded bg-[#101424] border border-[#202952] text-indigo-400 font-extrabold uppercase text-xs tracking-wider hover:bg-indigo-500 hover:text-white transition-all flex items-center gap-1 cursor-pointer"
                                title={`Visit DOI: ${res.metadata.doi}`}
                              >
                                DOI: {res.metadata.doi} ↗
                              </a>
                            ) : (
                              <a
                                href={`https://search.crossref.org/?q=${encodeURIComponent(res.metadata?.title || res.text || '')}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-1 rounded bg-[#1f1912] border border-[#40301a] text-amber-400 font-extrabold uppercase text-xs tracking-wider hover:bg-amber-500 hover:text-black transition-all flex items-center gap-1 cursor-pointer"
                                title="Search title in Crossref"
                              >
                                Search Crossref ↗
                              </a>
                            )
                          )}

                          {/* Reactome link if it is a pathway */}
                          {(searchCategory === 'pathways' || res.entity_id.startsWith('R-HSA-')) && (
                            <a
                              href={`https://reactome.org/content/detail/${res.entity_id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1 rounded bg-[#132014] border border-[#234026] text-emerald-400 font-extrabold uppercase text-xs tracking-wider hover:bg-emerald-500 hover:text-black transition-all flex items-center gap-1 cursor-pointer"
                              title="Open pathway in Reactome"
                            >
                              Reactome: {res.entity_id} ↗
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                ) : hasSearched ? (
                  <div className="bg-[#0b0d10]/40 border border-red-500/10 rounded-2xl p-12 text-center select-none flex flex-col items-center justify-center">
                    <AlertTriangle size={24} className="text-amber-500 mb-4 animate-bounce" />
                    <h3 className="text-xs font-black text-white uppercase tracking-wider">Insufficient Evidence Found</h3>
                    <p className="text-[13px] text-slate-500 font-bold uppercase tracking-wider max-w-xs mt-2 leading-relaxed">
                      No significant semantic vectors exceeded confidence thresholds. Please expand search parameters or consult public registries.
                    </p>
                  </div>
                ) : (
                  <div className="bg-[#0b0d10]/40 border border-white/5 rounded-2xl p-12 text-center select-none flex flex-col items-center justify-center">
                    <Search size={24} className="text-slate-600 mb-4 animate-pulse" />
                    <h3 className="text-xs font-black text-white uppercase tracking-wider">Semantic Query Awaiting Run</h3>
                    <p className="text-[13px] text-slate-500 font-bold uppercase tracking-wider max-w-xs mt-2 leading-relaxed">
                      Enter target research query phrase on the left to compute literature embedding similarity indices.
                    </p>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'overlap' && (
              <motion.div
                key="overlap-workspace"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="space-y-6"
              >
                {loading ? (
                  <div className="space-y-6 animate-pulse">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div className="bg-slate-900/70 border border-white/5 rounded-2xl p-6 h-28 flex flex-col items-center justify-center">
                        <div className="h-2.5 w-32 bg-white/10 rounded mb-3" />
                        <div className="h-8 w-20 bg-white/10 rounded" />
                      </div>
                      <div className="bg-slate-900/70 border border-white/5 rounded-2xl p-6 h-28 flex flex-col items-center justify-center">
                        <div className="h-2.5 w-32 bg-white/10 rounded mb-3" />
                        <div className="h-5 w-24 bg-white/10 rounded" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-slate-900/40 border border-white/5 rounded-xl p-4 h-16" />
                      <div className="bg-slate-900/40 border border-white/5 rounded-xl p-4 h-16" />
                    </div>
                    <div className="p-6 bg-slate-900/40 border border-white/5 rounded-2xl h-40 space-y-4">
                      <div className="h-3 w-1/3 bg-white/10 rounded" />
                      <div className="h-2 bg-white/5 rounded w-full" />
                      <div className="h-2 bg-white/5 rounded w-5/6" />
                      <div className="h-2 bg-white/5 rounded w-4/5" />
                    </div>
                  </div>
                ) : overlapResult ? (
                  <>
                    {/* Centroid Similarity Score */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div className="premium-card p-6 flex flex-col items-center justify-center text-center space-y-2">
                        <span className="section-label mb-0 text-center">Centroid Cosine Similarity</span>
                        <div className="metric-value text-emerald-400">{(overlapResult.centroid_similarity * 100).toFixed(1)}%</div>
                      </div>
                      <div className="premium-card p-6 flex flex-col items-center justify-center text-center space-y-2">
                        <span className="section-label mb-0 text-center">Complementarity Rating</span>
                        <div className="text-lg font-black text-brand uppercase tracking-wider">{overlapResult.therapeutic_complementarity_rating}</div>
                      </div>
                    </div>

                    {/* Shared Telemetry */}
                    <div className="grid grid-cols-2 gap-6">
                      <div className="premium-card p-6 text-center space-y-1">
                        <span className="section-label mb-0 text-center">Shared target count</span>
                        <span className="metric-value block">{overlapResult.shared_targets_count}</span>
                      </div>
                      <div className="premium-card p-6 text-center space-y-1">
                        <span className="section-label mb-0 text-center">Shared pathways count</span>
                        <span className="metric-value block">{overlapResult.shared_pathways_count}</span>
                      </div>
                    </div>

                    {/* Overlaps breakdown */}
                    <ScientificCard title="Biological Centroid Basis" subtitle="Synthesized literature and pathway alignment basis text">
                      <p className="text-sm leading-relaxed text-slate-300 font-medium mb-4">
                        {overlapResult.mechanistic_basis}
                      </p>
                      <div className="border-t border-white/5 pt-4">
                        <span className="section-label">Overlapping Centroid Keywords</span>
                        <div className="flex flex-wrap gap-2">
                          {overlapResult.overlapping_keywords.map(kw => (
                            <span key={kw} className="px-2.5 py-1 rounded bg-white/5 border border-white/5 text-slate-400 font-bold uppercase text-[13px] tracking-wider">{kw}</span>
                          ))}
                        </div>
                      </div>
                    </ScientificCard>
                  </>
                ) : hasOverlapEvaluated ? (
                  <div className="bg-[#0b0d10]/40 border border-red-500/10 rounded-2xl p-12 text-center select-none flex flex-col items-center justify-center">
                    <AlertTriangle size={24} className="text-amber-500 mb-4 animate-bounce" />
                    <h3 className="text-xs font-black text-white uppercase tracking-wider">Insufficient Evidence Found</h3>
                    <p className="text-[13px] text-slate-500 font-bold uppercase tracking-wider max-w-xs mt-2 leading-relaxed">
                      No significant overlaps could be computed for the entered disease categories.
                    </p>
                  </div>
                ) : (
                  <div className="bg-[#0b0d10]/40 border border-white/5 rounded-2xl p-12 text-center select-none flex flex-col items-center justify-center">
                    <Sparkles size={24} className="text-slate-600 mb-4 animate-pulse" />
                    <h3 className="text-xs font-black text-white uppercase tracking-wider">Centroid Overlaps Awaiting Run</h3>
                    <p className="text-[13px] text-slate-500 font-bold uppercase tracking-wider max-w-xs mt-2 leading-relaxed">
                      Enter two distinct disease indications to evaluate semantic centroid vector similarity.
                    </p>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'hidden' && (
              <motion.div
                key="hidden-workspace"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="space-y-4"
              >
                {loading ? (
                  <div className="space-y-4 animate-pulse">
                    {[1, 2].map(i => (
                      <div key={i} className="p-5 bg-slate-900/40 border border-white/5 rounded-2xl space-y-4">
                        <div className="flex justify-between items-center border-b border-white/5 pb-3">
                          <div className="h-4 w-32 bg-white/10 rounded" />
                          <div className="h-4 w-20 bg-white/10 rounded" />
                        </div>
                        <div className="h-8 bg-white/5 rounded-xl border border-white/5 w-full" />
                        <div className="h-3 bg-white/5 rounded w-full" />
                        <div className="h-3 bg-white/5 rounded w-5/6" />
                      </div>
                    ))}
                  </div>
                ) : hiddenResults.length > 0 ? (
                  hiddenResults.map((res, idx) => (
                    <div
                      key={idx}
                      className="p-6 bg-[#0b0d10]/70 border border-white/5 rounded-2xl select-none space-y-5"
                    >
                      <div className="flex justify-between items-center border-b border-white/5 pb-4">
                        <div className="flex items-center gap-2.5">
                          <span className="px-2.5 py-0.5 rounded bg-brand/10 border border-brand/20 text-brand text-[13px] font-extrabold uppercase">{res.relationship_type}</span>
                          <span className="text-xs font-black text-white uppercase tracking-wider">{res.source_name} → {res.target_name}</span>
                        </div>
                        <span className="text-[13px] font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded uppercase tracking-widest">
                          Confidence: {Math.round(res.confidence_score * 100)}%
                        </span>
                      </div>

                      {/* Multi-Hop Path Visualizer Grid */}
                      <div className="flex flex-wrap items-center gap-3.5 text-xs font-black uppercase text-slate-400 bg-white/2 p-4 rounded-xl border border-white/5 select-none">
                        <span className="text-white">{res.source_name}</span>
                        <ChevronRight size={12} className="text-slate-600" />
                        {res.intermediate_nodes.map((node, nIdx) => (
                          <React.Fragment key={nIdx}>
                            <span className="text-emerald-400 font-extrabold">{node}</span>
                            <ChevronRight size={12} className="text-slate-600" />
                          </React.Fragment>
                        ))}
                        <span className="text-white">{res.target_name}</span>
                      </div>

                      {/* Summary details */}
                       <p className="text-xs md:text-sm text-slate-300 leading-relaxed font-semibold">
                        {res.scientific_rationale}
                      </p>

                      {res.pmid_references && res.pmid_references.length > 0 && (
                        <div className="border-t border-white/5 pt-4">
                          <span className="text-[13px] font-black text-slate-500 uppercase tracking-widest block mb-2">Supporting Publications</span>
                          <div className="flex flex-wrap gap-3">
                            {res.pmid_references.map((pmid) => {
                              const isDoi = pmid.includes('/') || !pmid.toUpperCase().startsWith('PMID');
                              const cleanId = pmid.replace(/^PMID[-:]\s*/i, '');
                              return (
                                <div key={pmid} className="flex items-center gap-1.5 bg-white/2 p-1.5 rounded-lg border border-white/5">
                                  {isDoi ? (
                                    <a
                                      href={cleanId.startsWith('http') ? cleanId : `https://doi.org/${cleanId}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="px-2 py-0.5 rounded bg-[#101424] border border-[#202952] text-indigo-400 font-extrabold uppercase text-xs tracking-wider hover:bg-indigo-500 hover:text-white transition-all flex items-center gap-1 cursor-pointer"
                                    >
                                      DOI: {cleanId} ↗
                                    </a>
                                  ) : (
                                    <>
                                      <a
                                        href={`https://pubmed.ncbi.nlm.nih.gov/${cleanId}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="px-2 py-0.5 rounded bg-[#0a1420] border border-[#162a40] text-sky-400 font-extrabold uppercase text-xs tracking-wider hover:bg-sky-400 hover:text-black transition-all flex items-center gap-1 cursor-pointer"
                                      >
                                        PubMed: {pmid} ↗
                                      </a>
                                      <a
                                        href={`https://search.crossref.org/?q=${encodeURIComponent(pmid)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="px-2 py-0.5 rounded bg-[#101424] border border-[#202952] text-indigo-400 font-extrabold uppercase text-xs tracking-wider hover:bg-indigo-500 hover:text-white transition-all flex items-center gap-1 cursor-pointer"
                                        title="Search reference in Crossref"
                                      >
                                        Crossref ↗
                                      </a>
                                    </>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                ) : hasHiddenDiscovered ? (
                  <div className="bg-[#0b0d10]/40 border border-red-500/10 rounded-2xl p-12 text-center select-none flex flex-col items-center justify-center">
                    <AlertTriangle size={24} className="text-amber-500 mb-4 animate-bounce" />
                    <h3 className="text-xs font-black text-white uppercase tracking-wider">Insufficient Evidence Found</h3>
                    <p className="text-[13px] text-slate-500 font-bold uppercase tracking-wider max-w-xs mt-2 leading-relaxed">
                      No indirect multi-hop vector pathways could be identified for the search parameter.
                    </p>
                  </div>
                ) : (
                  <div className="bg-[#0b0d10]/40 border border-white/5 rounded-2xl p-12 text-center select-none flex flex-col items-center justify-center">
                    <GitBranch size={24} className="text-slate-600 mb-4 animate-pulse" />
                    <h3 className="text-xs font-black text-white uppercase tracking-wider">Hidden Pathways Awaiting Run</h3>
                    <p className="text-[13px] text-slate-500 font-bold uppercase tracking-wider max-w-xs mt-2 leading-relaxed">
                      Enter research query parameter to explore indirect multi-hop vector therapeutic networks.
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

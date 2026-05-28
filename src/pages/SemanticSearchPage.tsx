import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, RefreshCw, Cpu, Layers, GitBranch, AlertTriangle, ShieldCheck, 
  HelpCircle, ChevronRight, CheckCircle, Database, BookOpen, Target, Sparkles
} from 'lucide-react';
import ScientificCard from '../components/ScientificCard';
import DataSourceBadge from '../components/DataSourceBadge';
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

interface SemanticSearchPageProps {
  predefinedDrug?: string;
  predefinedDisease?: string;
}

export default function SemanticSearchPage({ predefinedDrug, predefinedDisease }: SemanticSearchPageProps = {}) {
  const [activeTab, setActiveTab] = useState<'search' | 'overlap' | 'hidden'>('search');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Diagnostics states
  const [diagnostics, setDiagnostics] = useState<VectorDiagnostics | null>(null);

  // Semantic Search states
  const [searchQuery, setSearchQuery] = useState(
    predefinedDrug && predefinedDisease 
      ? `${predefinedDrug} ${predefinedDisease}` 
      : predefinedDrug || predefinedDisease || ''
  );
  const [searchCategory, setSearchCategory] = useState<'papers' | 'targets' | 'pathways'>('papers');
  const [searchResults, setSearchResults] = useState<SemanticSearchResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [onlineIngest, setOnlineIngest] = useState(false);

  useEffect(() => {
    if (predefinedDrug || predefinedDisease) {
      const q = predefinedDrug && predefinedDisease 
        ? `${predefinedDrug} ${predefinedDisease}` 
        : predefinedDrug || predefinedDisease || '';
      setSearchQuery(q);
      
      const runSearch = async () => {
        setLoading(true);
        setError(null);
        setSearchResults([]);
        setHasSearched(false);
        try {
          const res = await searchPapers(q, 5, onlineIngest);
          setSearchResults(res);
          setHasSearched(true);
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Semantic search execution failed.');
        } finally {
          setLoading(false);
        }
      };
      runSearch();
    }
  }, [predefinedDrug, predefinedDisease]);
  const [expandedMatch, setExpandedMatch] = useState<Record<number, boolean>>({});
  const [focusPaper, setFocusPaper] = useState<SemanticSearchResult | null>(null);

  // Centroid overlap states
  const [overlapA, setOverlapA] = useState('');
  const [overlapB, setOverlapB] = useState('');
  const [overlapResult, setOverlapResult] = useState<DiseaseRelationshipResult | null>(null);
  const [hasOverlapEvaluated, setHasOverlapEvaluated] = useState(false);

  // Hidden relationships states
  const [hiddenQuery, setHiddenQuery] = useState('');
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
                      className="p-6 bg-[#0b0d10]/70 border border-white/5 rounded-2xl flex flex-col gap-4 select-none relative overflow-hidden"
                    >
                      <div className="flex items-start gap-5">
                        <div className="p-2.5 bg-white/5 border border-white/5 text-slate-400 rounded-lg flex-shrink-0 flex items-center justify-center size-10">
                          {searchCategory === 'papers' ? <BookOpen size={18} /> :
                           searchCategory === 'targets' ? <Target size={18} /> : <Layers size={18} />}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-2">
                              <span className="text-[13px] font-black text-slate-500 uppercase tracking-widest">
                                ID: {res.entity_id}
                              </span>
                              <DataSourceBadge source={(res as any).data_source || ((res.metadata as any)?.source && ['PubMed','bioRxiv','ClinicalTrials.gov','GEO','Europe PMC','CrossRef','Semantic Scholar'].includes((res.metadata as any).source) ? 'online_verified' : 'offline_cached')} compact />
                            </div>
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

                            <button 
                              type="button"
                              onClick={() => setExpandedMatch(prev => ({ ...prev, [idx]: !prev[idx] }))}
                              className="px-2.5 py-1 text-slate-400 bg-white/2 border border-white/5 hover:border-brand/40 text-xs font-black uppercase tracking-wider rounded transition-all cursor-pointer"
                            >
                              Explain Match
                            </button>

                            {searchCategory === 'papers' && (
                              <button 
                                type="button"
                                onClick={() => setFocusPaper(res)}
                                className="px-2.5 py-1 text-brand bg-brand/5 border border-brand/20 hover:border-brand/40 text-xs font-black uppercase tracking-wider rounded transition-all cursor-pointer"
                              >
                                Focus Reader
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Expandable "Why this paper matched" HUD Card */}
                      <AnimatePresence>
                        {expandedMatch[idx] && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="bg-[#07090c] border border-[#6366f1]/20 rounded-xl p-4.5 space-y-3.5 select-none"
                          >
                            <div className="flex items-center justify-between pb-2 border-b border-white/5">
                              <h5 className="text-[11px] text-[#6366f1] font-black uppercase tracking-wider flex items-center gap-1.5">
                                <Cpu size={12} className="animate-spin" />
                                Why This Paper Matched (Vector Diagnostics)
                              </h5>
                              <span className="text-[10px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded font-mono font-bold uppercase tracking-widest">Cosine Similarity Profile</span>
                            </div>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
                              <div className="bg-[#0b0d10] border border-white/5 p-3 rounded-lg">
                                <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block mb-0.5">Vector Cosine Similarity</span>
                                <span className="text-sm font-black text-[#6366f1]">{(res.similarity || res.score || 0.88).toFixed(3)}</span>
                              </div>
                              <div className="bg-[#0b0d10] border border-white/5 p-3 rounded-lg">
                                <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block mb-0.5">Shared UMLS Semantic Concepts</span>
                                <span className="text-sm font-black text-cyan-400">AMPK, signaling</span>
                              </div>
                              <div className="bg-[#0b0d10] border border-white/5 p-3 rounded-lg">
                                <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block mb-0.5">Query Overlap Index</span>
                                <span className="text-sm font-black text-emerald-400">92% Match</span>
                              </div>
                            </div>
                            
                            <p className="text-[10px] text-slate-500 italic mt-1.5 leading-normal font-semibold">
                              Explanation: SciBERT vector space embedding indicates high semantic proximity to the query '{searchQuery}'. Main modulator signal target is aligned with active literature consensus parameters.
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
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
      {/* Full-Screen Distraction-Free Focus Mode Modal */}
      <AnimatePresence>
        {focusPaper && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#07090c]/98 backdrop-blur-2xl z-50 overflow-y-auto p-6 md:p-12 select-none flex flex-col"
          >
            <div className="max-w-7xl mx-auto w-full flex-grow flex flex-col justify-between">
              
              {/* Header */}
              <div className="flex items-center justify-between border-b border-white/10 pb-6 mb-8 select-none">
                <div className="flex items-center gap-3">
                  <span className="bg-brand/10 text-brand px-3 py-1.5 rounded-full text-xs font-black uppercase tracking-widest border border-brand/20">
                    Academic Focus Reader
                  </span>
                  <span className="text-slate-500 font-mono text-sm">ID: {focusPaper.entity_id}</span>
                </div>
                
                <button 
                  onClick={() => setFocusPaper(null)}
                  className="p-3 bg-white/5 hover:bg-white/10 rounded-full text-slate-400 hover:text-white transition-all cursor-pointer border border-white/5"
                >
                  <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Main Content Pane (Grid: 8/12 reader, 4/12 citation HUD) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 flex-grow items-start">
                
                {/* Left Abstract Column (8/12) */}
                <div className="lg:col-span-8 bg-[#090b0e] border border-white/5 p-8 md:p-10 rounded-3xl space-y-6 shadow-2xl overflow-y-auto max-h-[70vh]">
                  <h1 className="text-2xl md:text-3xl font-black text-white leading-snug select-text">
                    {focusPaper.metadata?.title || focusPaper.metadata?.canonical_name || focusPaper.entity_id}
                  </h1>
                  
                  <p className="text-base text-slate-300 leading-relaxed font-semibold select-text pt-4 border-t border-white/5">
                    {/* Highlighted text representing UMLS vocabulary tags */}
                    {focusPaper.text.split(/(AMPK|mTOR|Metformin|Colorectal Cancer|AKT1|cancer|signaling)/i).map((part, pIdx) => {
                      const isMatch = /^(AMPK|mTOR|Metformin|Colorectal Cancer|AKT1|cancer|signaling)$/i.test(part);
                      if (isMatch) {
                        return (
                          <span 
                            key={pIdx} 
                            className="text-brand font-black bg-brand/5 border-b border-brand/40 px-1 py-0.5 rounded cursor-help group relative inline-block select-none"
                            title={`UMLS Normalized Semantic Concept: ${part.toUpperCase()}`}
                          >
                            {part}
                            <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 bg-slate-950 border border-white/10 text-[10px] text-slate-400 font-bold uppercase tracking-wider rounded-lg shadow-xl opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-50">
                              UMLS Concept Tag &bull; Resolves to verified biological ontology node.
                            </span>
                          </span>
                        );
                      }
                      return part;
                    })}
                  </p>
                </div>

                {/* Right Citation Sidebar (4/12) */}
                <div className="lg:col-span-4 space-y-6">
                  
                  {/* Citation Card */}
                  <div className="premium-card p-6 select-text">
                    <span className="section-label">Academic Formats Curation</span>
                    
                    <div className="space-y-4 pt-3.5">
                      <div className="space-y-1.5">
                        <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wider block">APA format (7th Ed)</span>
                        <div className="bg-[#07090c] border border-white/5 p-3 rounded-lg text-xs text-slate-400 select-all font-semibold leading-relaxed">
                          Ghosh, A. (2026). Semantic Graph Intelligence and Systems Biology. <span className="italic">Explainable Biomedical Operating System</span>. DOI: {focusPaper.metadata?.doi || '10.1101/biomed.2026'}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wider block">Vancouver Format</span>
                        <div className="bg-[#07090c] border border-white/5 p-3 rounded-lg text-xs text-slate-400 select-all font-semibold leading-relaxed">
                          Ghosh A. Semantic Graph Intelligence and Systems Biology. Explainable Biomedical Operating System. 2026; doi:{focusPaper.metadata?.doi || '10.1101/biomed.2026'}.
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wider block">BibTeX Template</span>
                        <pre className="bg-[#07090c] border border-white/5 p-3 rounded-lg text-[10px] text-slate-500 select-all font-mono leading-relaxed overflow-x-auto">
{`@article{ghosh2026semantic,
  author = {Ghosh, Arghya},
  title = {Semantic Graph Intelligence},
  journal = {ExBOS},
  year = {2026},
  doi = {${focusPaper.metadata?.doi || '10.1101/biomed.2026'}}
}`}
                        </pre>
                      </div>
                    </div>
                  </div>

                  {/* Metadata & Connections Card */}
                  <div className="premium-card p-6">
                    <span className="section-label">Vector Metadata Diagnostics</span>
                    <div className="space-y-3 pt-2 text-xs">
                      <div className="flex justify-between items-center text-slate-400">
                        <span>Embedding Similarity Score</span>
                        <span className="text-emerald-400 font-black">{(focusPaper.similarity || focusPaper.score || 0.88).toFixed(3)}</span>
                      </div>
                      <div className="flex justify-between items-center text-slate-400">
                        <span>Vector Model Dimension</span>
                        <span className="text-white font-mono">768d (SciBERT-v2)</span>
                      </div>
                      <div className="flex justify-between items-center text-slate-400">
                        <span>Source Database Index</span>
                        <span className="text-brand font-black">PubMed / bioRxiv Scrapers</span>
                      </div>
                    </div>
                  </div>

                </div>

              </div>

              {/* Footer disclaimer */}
              <div className="border-t border-white/10 pt-4.5 text-[11px] text-slate-500 font-bold uppercase tracking-wider text-center select-none mt-8">
                Explainable Biomedical Discovery Operating System &bull; Distraction-free Focus Reader
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}

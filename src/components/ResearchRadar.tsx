import React, { useState, useEffect, useMemo } from 'react';
import { 
  Target, 
  Activity, 
  GitBranch, 
  Award, 
  ExternalLink, 
  ChevronRight, 
  BookOpen, 
  ThumbsUp, 
  ShieldAlert, 
  Sparkles, 
  Network, 
  Search, 
  SlidersHorizontal, 
  Calendar, 
  TrendingUp, 
  Layers, 
  X, 
  FileText, 
  HelpCircle,
  Clock,
  HeartPulse,
  Eye
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import { 
  fetchRadarEvents, 
  fetchTrendingMetrics, 
  RadarEvent, 
  TrendingMetrics,
  SupportingLiterature
} from '../services/radarService';

import {
  searchPapers,
  searchTargets,
  searchMechanisms
} from '../services/vectorSearchService';

export default function ResearchRadar() {
  // State management
  const [events, setEvents] = useState<RadarEvent[]>([]);
  const [metrics, setMetrics] = useState<TrendingMetrics | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  
  // Filtering States
  const [search, setSearch] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [minConfidence, setMinConfidence] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<'feed' | 'timeline' | 'literature'>('feed');
  const [litSearch, setLitSearch] = useState<string>('');

  // Interactive Exploration States
  const [selectedEvent, setSelectedEvent] = useState<RadarEvent | null>(null);
  const [selectedTimelineEventId, setSelectedTimelineEventId] = useState<string | null>(null);

  // Online Scholar Search states
  const [onlinePapers, setOnlinePapers] = useState<any[]>([]);
  const [onlineTargets, setOnlineTargets] = useState<any[]>([]);
  const [onlinePathways, setOnlinePathways] = useState<any[]>([]);
  const [loadingScholar, setLoadingScholar] = useState<boolean>(false);
  const [scholarError, setScholarError] = useState<string | null>(null);
  const [hasSearchedScholar, setHasSearchedScholar] = useState<boolean>(false);

  // Featured drug repurposing papers in the sidebar
  const [repurposingPapers, setRepurposingPapers] = useState<any[]>([]);
  const [loadingRepurposingPapers, setLoadingRepurposingPapers] = useState<boolean>(false);

  // Dynamic Featured repurposing publications mount
  useEffect(() => {
    async function loadFeatured() {
      setLoadingRepurposingPapers(true);
      try {
        const results = await searchPapers("new drug repurposing", 3, true);
        setRepurposingPapers(results);
      } catch (err) {
        console.error("Failed to fetch trending repurposing publications:", err);
      } finally {
        setLoadingRepurposingPapers(false);
      }
    }
    loadFeatured();
  }, []);

  const runOnlineScholarSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!litSearch.trim()) return;
    setLoadingScholar(true);
    setScholarError(null);
    setHasSearchedScholar(true);
    try {
      const [papersResult, targetsResult, pathwaysResult] = await Promise.all([
        searchPapers(litSearch, 10, true),
        searchTargets(litSearch, 5, false),
        searchMechanisms(litSearch, 5, false)
      ]);
      setOnlinePapers(papersResult);
      setOnlineTargets(targetsResult);
      setOnlinePathways(pathwaysResult);
    } catch (err: any) {
      setScholarError(err.message || 'Failed to execute Google Scholar online search.');
    } finally {
      setLoadingScholar(false);
    }
  };

  // Load Initial Data
  useEffect(() => {
    async function loadData() {
      setLoading(true);
      setError(null);
      try {
        const [eventsData, metricsData] = await Promise.all([
          fetchRadarEvents({ 
            category: selectedCategory, 
            minConfidence: minConfidence > 0 ? minConfidence : undefined, 
            search: search.trim() ? search : undefined 
          }),
          fetchTrendingMetrics()
        ]);
        setEvents(eventsData);
        setMetrics(metricsData);
      } catch (err: any) {
        loggerError(err);
        setError(err.message || 'Failed to load biomedical research radar data.');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [selectedCategory, minConfidence, search]);

  const loggerError = (err: any) => {
    console.error('[Radar UI Error]', err);
  };

  // Quick reload function
  const handleResetFilters = () => {
    setSearch('');
    setSelectedCategory('all');
    setMinConfidence(0);
  };

  // Helper for category-specific styling
  const getCategoryStyles = (category: string) => {
    switch (category.toLowerCase()) {
      case 'discovery':
        return {
          bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
          glow: 'shadow-emerald-500/5 border-emerald-500/30',
          accent: 'emerald',
          badge: 'Latest Discovery',
          icon: BookOpen
        };
      case 'target':
        return {
          bg: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
          glow: 'shadow-purple-500/5 border-purple-500/30',
          accent: 'purple',
          badge: 'Emerging Target',
          icon: Target
        };
      case 'repurposing':
        return {
          bg: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
          glow: 'shadow-cyan-500/5 border-cyan-500/30',
          accent: 'cyan',
          badge: 'Repurposing Lead',
          icon: CompassIcon
        };
      case 'trial':
        return {
          bg: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
          glow: 'shadow-amber-500/5 border-amber-500/30',
          accent: 'amber',
          badge: 'Clinical Trial',
          icon: Award
        };
      case 'contradiction':
        return {
          bg: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
          glow: 'shadow-rose-500/5 border-rose-500/30',
          accent: 'rose',
          badge: 'Contradiction Alert',
          icon: ShieldAlert
        };
      case 'pathway':
        return {
          bg: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
          glow: 'shadow-indigo-500/5 border-indigo-500/30',
          accent: 'indigo',
          badge: 'Trending Pathway',
          icon: GitBranch
        };
      case 'interaction':
        return {
          bg: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
          glow: 'shadow-blue-500/5 border-blue-500/30',
          accent: 'blue',
          badge: 'Novel Interaction',
          icon: Network
        };
      default:
        return {
          bg: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
          glow: 'shadow-slate-500/5 border-slate-500/30',
          accent: 'slate',
          badge: 'Scientific Event',
          icon: Layers
        };
    }
  };

  // Custom Compass component since standard lucide compass could be fine
  function CompassIcon(props: any) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={props.size || 16}
        height={props.size || 16}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={props.className}
      >
        <circle cx="12" cy="12" r="10" />
        <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
      </svg>
    );
  }

  // Calculate timeline events chronologically
  const timelineEvents = useMemo(() => {
    return [...events].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [events]);

  // Unique list of all literature citations aggregated from events
  const allLiterature = useMemo(() => {
    const litMap = new Map<string, { lit: SupportingLiterature; event: RadarEvent }>();
    events.forEach(ev => {
      ev.supporting_literature.forEach(lit => {
        const key = lit.pmid || lit.doi || lit.url || lit.title;
        if (!litMap.has(key)) {
          litMap.set(key, { lit, event: ev });
        }
      });
    });
    return Array.from(litMap.values());
  }, [events]);

  // Filtered literature citations based on search
  const filteredLiterature = useMemo(() => {
    if (!litSearch.trim()) return allLiterature;
    const q = litSearch.toLowerCase();
    return allLiterature.filter(item => 
      item.lit.title.toLowerCase().includes(q) ||
      (item.lit.authors && item.lit.authors.toLowerCase().includes(q)) ||
      (item.lit.journal && item.lit.journal.toLowerCase().includes(q)) ||
      (item.lit.pmid && item.lit.pmid.includes(q)) ||
      (item.lit.doi && item.lit.doi.toLowerCase().includes(q))
    );
  }, [allLiterature, litSearch]);

  // Handle clicking a timeline step
  const handleTimelineStepSelect = (ev: RadarEvent) => {
    setSelectedTimelineEventId(ev.id);
    setSelectedEvent(ev); // open detail drawer
  };

  return (
    <div className="w-full bg-[#090b0e] text-slate-100 min-h-screen relative p-6 font-sans overflow-x-hidden">
      {/* Background Ambience */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-brand/5 rounded-full blur-[120px] pointer-events-none z-0" />
      <div className="absolute bottom-10 right-10 w-[400px] h-[400px] bg-indigo-500/5 rounded-full blur-[120px] pointer-events-none z-0" />

      {/* ── HEADER PANEL ──────────────────────────────────────────────────────── */}
      <div className="w-full max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between border-b border-white/5 pb-6 mb-8 relative z-10 select-none">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-brand/10 text-brand px-2.5 py-0.5 rounded-full text-xs font-extrabold uppercase tracking-widest border border-brand/20 animate-pulse">
              Intelligence Workspace
            </span>
            {metrics && (
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold uppercase tracking-widest border ${
                metrics.status === 'connected' 
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                  : 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'
              }`}>
                {metrics.status === 'connected' ? 'Neo4j Live' : 'Sandbox Fallback'}
              </span>
            )}
          </div>
          
          <h1 className="text-3xl font-black tracking-tight text-white flex items-center gap-2 mt-2">
            <Network className="text-brand animate-spin-slow" size={28} />
            Research Radar
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-xl leading-relaxed">
            Real-time visual monitoring system mapping biological discoveries, emerging molecular targets, repurposing models, clinical trials progress, and contradictory findings.
          </p>
        </div>

        {/* Tab switchers */}
        <div className="flex bg-[#0f1115] p-1 border border-white/5 rounded-xl text-xs font-extrabold uppercase tracking-wider mt-4 md:mt-0 shadow-inner">
          <button
            onClick={() => setActiveTab('feed')}
            className={`px-4 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'feed' ? 'bg-brand/10 text-brand border border-brand/20 shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers size={12} />
            Discoveries Feed
          </button>
          <button
            onClick={() => setActiveTab('timeline')}
            className={`px-4 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'timeline' ? 'bg-brand/10 text-brand border border-brand/20 shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Clock size={12} />
            Timeline Explorer
          </button>
          <button
            onClick={() => setActiveTab('literature')}
            className={`px-4 py-2 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'literature' ? 'bg-brand/10 text-brand border border-brand/20 shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BookOpen size={12} />
            Literature Surveillance
          </button>
        </div>
      </div>

      {/* ── METRIC TICKER CARDS ────────────────────────────────────────────────── */}
      {metrics && (
        <div className="w-full max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-8 relative z-10 select-none">
          {[
            { label: 'Discoveries', count: metrics.metrics.discoveries, color: 'text-emerald-400' },
            { label: 'Emerging Targets', count: metrics.metrics.emerging_targets, color: 'text-purple-400' },
            { label: 'Repurposing Leads', count: metrics.metrics.repurposing_insights, color: 'text-cyan-400' },
            { label: 'Clinical Trials', count: metrics.metrics.clinical_trials, color: 'text-amber-400' },
            { label: 'Contradictions', count: metrics.metrics.contradiction_alerts, color: 'text-rose-400' },
            { label: 'Trending Pathways', count: metrics.metrics.trending_pathways, color: 'text-indigo-400' },
            { label: 'Interactions', count: metrics.metrics.protein_interactions, color: 'text-blue-400' }
          ].map((m, idx) => (
            <div key={idx} className="clean-card bg-slate-900/30 border-white/5 hover:border-white/10 p-4.5 flex flex-col justify-between transition-colors shadow shadow-brand/5">
              <span className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">{m.label}</span>
              <div className="flex items-baseline justify-between mt-2.5">
                <span className={`text-3xl font-black ${m.color}`}>{m.count}</span>
                <span className="text-[12px] text-slate-500 font-extrabold uppercase tracking-wide">Active</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── MAIN WORKSPACE CONTENT ─────────────────────────────────────────────── */}
      <div className="w-full max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-4 gap-8 relative z-10 items-start">
        
        {/* ── COLUMN 1: SIDEBAR FILTERS & QUICK TRENDS (1/4 width) ───────────────── */}
        <div className="lg:col-span-1 space-y-6 select-none">
          
          {/* Filtering Console Card */}
          <div className="clean-card bg-slate-950/80 border-white/5 p-5 shadow-2xl relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-b from-brand/5 to-transparent pointer-events-none opacity-20" />
            <h3 className="text-xs font-black uppercase text-slate-200 flex items-center gap-2 mb-4">
              <SlidersHorizontal size={14} className="text-brand" />
              Filter Console
            </h3>

            {/* Text Search */}
            <div className="space-y-2 mb-5">
              <label className="text-xs text-slate-400 font-extrabold uppercase tracking-wider">Search Keywords</label>
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                <input 
                  type="text"
                  placeholder="e.g. Metformin, SIRT1, trial..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full bg-[#0c0e12] border border-white/5 rounded-lg pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:border-brand/40 placeholder-slate-600 transition-colors"
                />
              </div>
            </div>

            {/* Category Pills */}
            <div className="space-y-2.5 mb-5">
              <label className="text-xs text-slate-400 font-extrabold uppercase tracking-wider block">Evidence Category</label>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'all', label: 'All Fields' },
                  { id: 'discovery', label: 'Discoveries' },
                  { id: 'target', label: 'Targets' },
                  { id: 'repurposing', label: 'Repurposing' },
                  { id: 'trial', label: 'Trials' },
                  { id: 'contradiction', label: 'Contradictions' },
                  { id: 'pathway', label: 'Pathways' },
                  { id: 'interaction', label: 'Interactions' }
                ].map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-extrabold uppercase transition-all cursor-pointer ${
                      selectedCategory === cat.id 
                        ? 'bg-brand/20 text-brand border border-brand/30 shadow' 
                        : 'bg-[#0f1115] text-slate-400 hover:text-slate-200 border border-white/5'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Confidence Slider */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs text-slate-400 font-extrabold uppercase tracking-wider">
                <span>Min Confidence</span>
                <span className="text-brand font-black">{(minConfidence * 100).toFixed(0)}%</span>
              </div>
              <input 
                type="range"
                min="0"
                max="0.95"
                step="0.05"
                value={minConfidence}
                onChange={(e) => setMinConfidence(parseFloat(e.target.value))}
                className="w-full h-1 bg-[#0c0e12] border border-white/5 rounded-lg appearance-none cursor-pointer accent-brand"
              />
              <div className="flex justify-between text-[11px] text-slate-500 font-extrabold">
                <span>0% (ALL EVIDENCE)</span>
                <span>95% (CRITICAL)</span>
              </div>
            </div>

            {/* Reset Filter Button */}
            {(search || selectedCategory !== 'all' || minConfidence > 0) && (
              <button
                onClick={handleResetFilters}
                className="w-full mt-4 bg-slate-900 hover:bg-slate-800 border border-white/5 py-2.5 rounded-lg text-xs font-extrabold text-slate-400 hover:text-slate-200 uppercase tracking-widest transition-all cursor-pointer"
              >
                Reset All Filters
              </button>
            )}
          </div>

          {/* Emerging Targets Ticker */}
          {metrics && metrics.emerging_targets && (
            <div className="clean-card bg-slate-950/80 border-white/5 p-5 shadow-2xl relative overflow-hidden">
              <h3 className="text-xs font-black uppercase text-slate-200 flex items-center gap-2 mb-4">
                <TrendingUp size={14} className="text-purple-400" />
                Emerging Targets
              </h3>
              
              <div className="space-y-3.5">
                {metrics.emerging_targets.map((tgt, idx) => (
                  <div key={idx} className="border-b border-white/5 last:border-b-0 pb-3 last:pb-0">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-sm font-extrabold text-slate-100">{tgt.name}</span>
                      <span className="text-xs text-emerald-400 font-black bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                        {tgt.velocity} Citations
                      </span>
                    </div>
                    {/* Progress velocity bar */}
                    <div className="w-full h-[4px] bg-slate-900 rounded-full overflow-hidden mb-2">
                      <div 
                        className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full" 
                        style={{ width: tgt.velocity }}
                      />
                    </div>
                    {/* Pathways */}
                    <div className="flex flex-wrap gap-1.5">
                      {tgt.pathways.slice(0, 2).map((path, pidx) => (
                        <span key={pidx} className="text-xs bg-white/5 text-slate-300 border border-white/5 px-2 py-0.5 rounded font-black uppercase">
                          {path}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Trending Pathways */}
          {metrics && metrics.trending_pathways && (
            <div className="clean-card bg-slate-950/80 border-white/5 p-5 shadow-2xl relative overflow-hidden">
              <h3 className="text-xs font-black uppercase text-slate-200 flex items-center gap-2 mb-4">
                <GitBranch size={14} className="text-indigo-400" />
                Trending Pathways
              </h3>
              
              <div className="space-y-3.5">
                {metrics.trending_pathways.map((path, idx) => (
                  <div key={idx} className="border-b border-white/5 last:border-b-0 pb-3 last:pb-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-extrabold text-slate-200 truncate max-w-[140px]" title={path.name}>
                        {path.name.replace("Pathway (KEGG:", "")}
                      </span>
                      <span className="text-xs text-slate-400 font-bold uppercase">
                        Score: {path.activity_index}
                      </span>
                    </div>
                    
                    {/* activity bar */}
                    <div className="w-full h-[3px] bg-slate-900 rounded-full overflow-hidden mb-1.5">
                      <div 
                        className="h-full bg-gradient-to-r from-indigo-500 to-blue-500 rounded-full" 
                        style={{ width: `${parseInt(path.activity_index.split('/')[0])}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs font-extrabold text-slate-500">
                      <span className="uppercase">Style: {path.style}</span>
                      <span className="text-slate-600 uppercase">Mediators: {path.mediators.length}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Featured Drug Repurposing Publications Card */}
          <div className="clean-card bg-slate-950/80 border-white/5 p-5 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-[120px] h-[120px] bg-brand/5 rounded-full blur-[60px] pointer-events-none" />
            <h3 className="text-xs font-black uppercase text-slate-200 flex items-center gap-2 mb-4">
              <Sparkles size={14} className="text-brand animate-pulse" />
              Trending Repurposing Leads
            </h3>
            
            {loadingRepurposingPapers ? (
              <div className="flex flex-col items-center justify-center py-8 text-slate-500 text-xs">
                <Network className="animate-spin text-brand mb-2" size={20} />
                Scanning PubMed feeds...
              </div>
            ) : repurposingPapers.length === 0 ? (
              <div className="text-slate-500 text-xs py-4 text-center">No trending publications cached yet.</div>
            ) : (
              <div className="space-y-3">
                {repurposingPapers.map((paper, idx) => {
                  const paperTitle = paper.metadata?.title || paper.text || "Scientific Publication";
                  const authors = paper.metadata?.authors || "Lead Researchers";
                  const journal = paper.metadata?.journal || "PubMed Central";
                  const year = paper.metadata?.published_year || paper.metadata?.year || "2026";
                  const pmid = paper.metadata?.pmid || "";
                  const doi = paper.metadata?.doi || "";

                  return (
                    <div key={idx} className="border-b border-white/5 last:border-b-0 pb-3 last:pb-0 select-text">
                      <h4 className="text-xs font-black text-slate-100 line-clamp-2 hover:text-brand transition-colors mb-1.5" title={paperTitle}>
                        {paperTitle}
                      </h4>
                      <div className="flex items-center justify-between text-[10px] text-slate-500 font-extrabold uppercase">
                        <span className="truncate max-w-[100px]">{authors}</span>
                        <span>{year}</span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[10px]">
                        <span className="text-indigo-400 font-bold">{journal}</span>
                        {doi ? (
                          <a 
                            href={`https://doi.org/${doi}`} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-brand hover:underline font-black flex items-center gap-0.5"
                          >
                            DOI ↗
                          </a>
                        ) : pmid ? (
                          <a 
                            href={`https://pubmed.ncbi.nlm.nih.gov/${pmid}`} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-brand hover:underline font-black flex items-center gap-0.5"
                          >
                            PMID ↗
                          </a>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

        {/* ── COLUMN 2: CENTRAL FEED/TIMELINE VIEWPORT (3/4 width) ───────────────── */}
        <div className="lg:col-span-3 min-h-[500px]">
          
          <AnimatePresence mode="wait">
            
            {/* VIEW A: DISCOVERIES FEED (Grid-based Cards) */}
            {activeTab === 'feed' && (
              <motion.div
                key="feed-panel"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25 }}
                className="space-y-6"
              >
                {loading ? (
                  <div className="flex flex-col items-center justify-center py-20 text-slate-500 text-xs">
                    <Network className="animate-spin text-brand mb-4" size={32} />
                    Calculating literature correlations and pathway density...
                  </div>
                ) : error ? (
                  <div className="flex flex-col items-center justify-center py-20 text-rose-500 text-xs">
                    <ShieldAlert size={36} className="text-rose-500 mb-2 animate-bounce" />
                    <span>Error: {error}</span>
                    <button 
                      onClick={() => handleResetFilters()} 
                      className="mt-4 px-4 py-1.5 rounded bg-rose-500/10 border border-rose-500/20 text-xs font-extrabold text-rose-400 uppercase tracking-widest hover:bg-rose-500/20 transition-colors"
                    >
                      Reset Filters & Try Again
                    </button>
                  </div>
                ) : events.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-24 text-slate-500 text-xs border border-white/5 bg-slate-950/20 rounded-2xl select-none">
                    <Search size={32} className="text-slate-600 mb-3" />
                    <span className="font-extrabold uppercase tracking-widest mb-1 text-slate-400">No Evidence Found</span>
                    <span>No publications or alerts matched your current search filters.</span>
                    <button 
                      onClick={handleResetFilters} 
                      className="mt-4 text-xs text-brand hover:text-brand-light font-extrabold uppercase tracking-widest underline"
                    >
                      Clear filters and reload all events
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {events.map((ev, idx) => {
                      const { bg: catBg, glow: catGlow, badge: catBadge, icon: Icon } = getCategoryStyles(ev.category);
                      
                      return (
                        <motion.div
                          key={ev.id}
                          initial={{ opacity: 0, y: 15 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.35, delay: idx * 0.05 }}
                          className={`clean-card p-5 bg-slate-950/70 hover:bg-slate-900/60 border border-white/5 hover:border-white/10 transition-all duration-300 flex flex-col justify-between shadow-lg hover:-translate-y-0.5 group cursor-pointer ${catGlow}`}
                          onClick={() => setSelectedEvent(ev)}
                        >
                          <div>
                            {/* Card Top Indicator Header */}
                            <div className="flex items-center justify-between mb-3.5 select-none">
                              <span className={`px-2.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider border ${catBg} flex items-center gap-1`}>
                                <Icon size={9} />
                                {catBadge}
                              </span>
                              
                              <div className="flex items-center gap-2.5 text-[11px] text-slate-500 font-bold uppercase">
                                <span className="flex items-center gap-1">
                                  <Calendar size={10} className="text-slate-600" />
                                  {ev.date}
                                </span>
                              </div>
                            </div>

                            {/* Title */}
                            <h3 className="text-sm font-black text-slate-100 leading-snug group-hover:text-white transition-colors flex items-start gap-1.5">
                              {ev.title}
                            </h3>

                            {/* Description */}
                            <p className="text-sm text-slate-400 mt-2 leading-relaxed line-clamp-3">
                              {ev.description}
                            </p>
                          </div>

                          {/* Footer Metrics Section */}
                          <div className="mt-5 pt-3.5 border-t border-white/5 flex items-center justify-between select-none">
                            {/* Confidence Progress Bar */}
                            <div className="flex items-center gap-2 flex-1 max-w-[120px]">
                              <ThumbsUp size={11} className="text-emerald-400" />
                              <div className="flex-1">
                                <div className="flex justify-between text-[10px] text-slate-500 font-bold">
                                  <span>CONFIDENCE</span>
                                  <span className="text-emerald-400 font-black">{(ev.confidence * 100).toFixed(0)}%</span>
                                </div>
                                <div className="w-full h-1 bg-slate-900 rounded-full overflow-hidden mt-0.5">
                                  <div 
                                    className="h-full bg-emerald-500 rounded-full" 
                                    style={{ width: `${ev.confidence * 100}%` }}
                                  />
                                </div>
                              </div>
                            </div>

                            {/* Lit Evidence Badge */}
                            <div className="flex items-center gap-1 bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] px-2 py-1 rounded text-xs font-extrabold uppercase text-slate-400 transition-colors">
                              <BookOpen size={10} className="text-indigo-400" />
                              <span>{ev.supporting_literature.length} Literature Source{ev.supporting_literature.length !== 1 ? 's' : ''}</span>
                            </div>

                            {/* Hover overlay preview text */}
                            <div className="text-xs text-brand font-extrabold uppercase tracking-wider flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform">
                              <Eye size={10} />
                              <span className="opacity-0 group-hover:opacity-100 transition-opacity">PREVIEW</span>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </motion.div>
            )}

            {/* VIEW B: TIMELINE EXPLORER (Chronological Event Stream) */}
            {activeTab === 'timeline' && (
              <motion.div
                key="timeline-panel"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25 }}
                className="space-y-8 select-none"
              >
                {/* Dynamic Horizontal Timeline Selector Track */}
                <div className="clean-card bg-slate-950/80 border-white/5 p-6 shadow-2xl relative overflow-hidden select-none">
                  <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.02),transparent_70%)] pointer-events-none" />
                  
                  <div className="flex items-center justify-between pb-4 border-b border-white/5 mb-6">
                    <div>
                      <h3 className="text-xs font-black uppercase text-slate-200 flex items-center gap-2">
                        <Clock className="text-brand animate-pulse" size={14} />
                        Biomedical Discovery Timeline
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">Chronological feed progression of newly indexed evidence & clinical trials</p>
                    </div>
                    <span className="text-[10px] bg-slate-900 border border-white/5 px-2 py-0.5 rounded text-slate-500 uppercase font-bold">
                      {timelineEvents.length} Events Mapped
                    </span>
                  </div>

                  {/* Horizontal Track Stepper */}
                  {timelineEvents.length === 0 ? (
                    <div className="text-center text-xs text-slate-500 py-10">No events matched filters to display chronologically.</div>
                  ) : (
                    <div className="w-full relative py-6">
                      
                      {/* Connection track background line */}
                      <div className="absolute left-[30px] right-[30px] h-[2px] bg-slate-900 border-b border-white/5 top-1/2 -translate-y-1/2 z-0" />
                      
                      <div className="flex justify-between items-center relative z-10 px-2 overflow-x-auto gap-4 scrollbar-thin">
                        {timelineEvents.map((ev, idx) => {
                          const { bg: catBg, glow: catGlow, icon: Icon } = getCategoryStyles(ev.category);
                          const isSelected = selectedTimelineEventId === ev.id;
                          
                          return (
                            <div key={ev.id} className="flex flex-col items-center min-w-[90px] group">
                              <span className="text-[10px] text-slate-500 font-extrabold uppercase mb-2 group-hover:text-slate-300 transition-colors">
                                {ev.date.split('-').slice(1).join('/')} {/* MM/DD */}
                              </span>

                              <button
                                onClick={() => handleTimelineStepSelect(ev)}
                                className={`w-10 h-10 rounded-full border flex items-center justify-center transition-all duration-300 relative cursor-pointer ${
                                  isSelected 
                                    ? 'border-brand bg-[#090b0e] text-brand scale-110 shadow-lg shadow-brand/10' 
                                    : 'border-white/5 bg-slate-950 text-slate-500 hover:text-slate-300 hover:border-white/10'
                                }`}
                              >
                                <Icon size={14} className={isSelected ? 'text-brand' : 'text-slate-400 group-hover:scale-105 transition-transform'} />
                                
                                {/* confidence circle ring overlay */}
                                {isSelected && (
                                  <div className="absolute inset-0 rounded-full border border-brand/40 animate-ping pointer-events-none" />
                                )}
                              </button>
                              
                              <span className="text-[11px] font-extrabold text-slate-400 mt-2 max-w-[80px] text-center truncate group-hover:text-white transition-colors" title={ev.title}>
                                {ev.title.split(' ')[0]} {ev.title.split(' ')[1] || ''}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Timeline Detail Split Screen Preview */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
                  
                  {/* Left list panel (1/3 weight) */}
                  <div className="md:col-span-1 clean-card bg-slate-950/80 border-white/5 p-4 shadow-2xl h-[420px] overflow-y-auto scrollbar-thin space-y-2">
                    <span className="text-xs font-extrabold text-slate-500 uppercase tracking-widest block pb-2 border-b border-white/5 mb-3">Chronological Log</span>
                    {timelineEvents.map((ev) => {
                      const { bg: catBg, icon: Icon } = getCategoryStyles(ev.category);
                      const isSelected = selectedTimelineEventId === ev.id;
                      
                      return (
                        <div
                          key={ev.id}
                          onClick={() => handleTimelineStepSelect(ev)}
                          className={`p-2.5 rounded-lg border transition-all cursor-pointer select-none ${
                            isSelected 
                              ? 'bg-slate-900 border-brand/30 shadow-md' 
                              : 'bg-[#0f1115]/50 border-white/5 hover:bg-slate-900/40'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[10px] text-slate-500 font-bold uppercase">{ev.date}</span>
                            <span className={`px-1.5 py-0.2 rounded text-[10px] font-extrabold uppercase border ${catBg} flex items-center gap-0.5`}>
                              <Icon size={7} />
                              {ev.category}
                            </span>
                          </div>
                          <h4 className="text-sm font-black text-slate-200 truncate">{ev.title}</h4>
                        </div>
                      );
                    })}
                  </div>

                  {/* Right selected event viewer (2/3 weight) */}
                  <div className="md:col-span-2 min-h-[420px]">
                    {selectedTimelineEventId ? (
                      (() => {
                        const activeEv = events.find(e => e.id === selectedTimelineEventId);
                        if (!activeEv) return <div className="text-center text-slate-500 text-xs py-20">Click on a timeline event to view details.</div>;
                        const { bg: catBg, badge: catBadge, icon: Icon } = getCategoryStyles(activeEv.category);
                        
                        return (
                          <motion.div
                            key={activeEv.id}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="clean-card bg-slate-950/80 border-brand/20 p-6 shadow-2xl relative flex flex-col justify-between h-[420px]"
                          >
                            <div className="absolute top-0 right-0 w-[200px] h-[200px] bg-brand/5 rounded-full blur-[80px] pointer-events-none" />
                            
                            <div>
                              {/* Header details */}
                              <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-4">
                                <span className={`px-2.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider border ${catBg} flex items-center gap-1`}>
                                  <Icon size={10} />
                                  {catBadge}
                                </span>
                                <span className="text-[11px] text-slate-500 font-bold uppercase">{activeEv.date}</span>
                              </div>

                              <h3 className="text-lg font-black text-white leading-snug">{activeEv.title}</h3>
                              
                              <p className="text-xs text-slate-400 mt-3.5 leading-relaxed">
                                {activeEv.description}
                              </p>

                              {/* Key metadata indicators */}
                              <div className="grid grid-cols-2 gap-3 mt-5">
                                {Object.entries(activeEv.metadata).slice(0, 4).map(([key, val]) => (
                                  <div key={key} className="bg-white/[0.01] border border-white/5 rounded p-2 text-xs">
                                    <span className="text-slate-500 font-bold uppercase block text-[10px] tracking-wider">{key.replace('_', ' ')}</span>
                                    <span className="text-slate-200 font-extrabold mt-0.5 block truncate" title={String(val)}>
                                      {String(val)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* bottom actions */}
                            <div className="pt-4 border-t border-white/5 flex items-center justify-between">
                              <div className="flex items-center gap-4 text-xs font-extrabold text-slate-500">
                                <span className="flex items-center gap-1 text-emerald-400">
                                  <ThumbsUp size={11} />
                                  {(activeEv.confidence * 100).toFixed(0)}% Confidence
                                </span>
                                <span>|</span>
                                <span className="flex items-center gap-1">
                                  <BookOpen size={11} className="text-indigo-400" />
                                  {activeEv.supporting_literature.length} Literature Mention{activeEv.supporting_literature.length !== 1 ? 's' : ''}
                                </span>
                              </div>

                              <button
                                onClick={() => setSelectedEvent(activeEv)}
                                className="bg-brand/10 hover:bg-brand/20 border border-brand/30 text-brand text-xs font-extrabold uppercase tracking-widest px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1 shadow"
                              >
                                Review Primary Evidence
                                <ChevronRight size={11} />
                              </button>
                            </div>

                          </motion.div>
                        );
                      })()
                    ) : (
                      <div className="clean-card bg-slate-950/20 border-white/5 rounded-2xl h-[420px] flex flex-col items-center justify-center text-slate-500 text-xs">
                        <Clock size={32} className="text-slate-700 mb-3" />
                        <span className="font-extrabold uppercase tracking-widest text-slate-400 mb-1">No Event Selected</span>
                        <span>Click any biological milestone along the timeline track above to inspect clinical data.</span>
                      </div>
                    )}
                  </div>

                </div>
              </motion.div>
            )}

            {/* VIEW C: LITERATURE SURVEILLANCE TAB */}
            {activeTab === 'literature' && (
              <motion.div
                key="literature-panel"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25 }}
                className="space-y-6"
              >
                <div className="clean-card bg-slate-950/80 border-white/5 p-6 shadow-2xl relative overflow-hidden">
                  <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.02),transparent_70%)] pointer-events-none" />
                  
                  <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-white/5 mb-6 gap-4">
                    <div>
                      <h3 className="text-sm font-black uppercase text-slate-200 flex items-center gap-2">
                        <BookOpen className="text-brand animate-pulse" size={16} />
                        Global Literature Surveillance Engine
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">Google Scholar-style real-time engine querying PubMed, bioRxiv, and medRxiv</p>
                    </div>
                    
                    <form onSubmit={runOnlineScholarSearch} className="flex items-center gap-3">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={14} />
                        <input 
                          type="text"
                          placeholder="Search PubMed / bioRxiv globally..."
                          value={litSearch}
                          onChange={(e) => setLitSearch(e.target.value)}
                          className="bg-[#0c0e12] border border-white/5 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-brand/40 placeholder-slate-600 transition-colors w-64 font-bold animate-none"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={loadingScholar}
                        className="bg-brand hover:bg-brand-light text-slate-900 border border-brand/20 py-1.5 px-4 rounded-lg text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 shadow"
                      >
                        {loadingScholar ? (
                          <>
                            <Network size={12} className="animate-spin" />
                            Indexing Scholar...
                          </>
                        ) : (
                          <>
                            <Sparkles size={12} />
                            Search Online
                          </>
                        )}
                      </button>
                    </form>
                  </div>

                  {scholarError && (
                    <div className="bg-rose-950/20 border border-rose-500/10 rounded-xl p-4 text-xs text-rose-400 font-semibold mb-6">
                      <ShieldAlert size={14} className="inline mr-1.5 text-rose-500" />
                      {scholarError}
                    </div>
                  )}

                  {loadingScholar ? (
                    <div className="flex flex-col items-center justify-center py-24 text-slate-500 text-xs">
                      <Network className="animate-spin text-brand mb-4" size={36} />
                      <span className="font-extrabold uppercase text-slate-200 tracking-wider">Scraping Biomedical Databases...</span>
                      <span className="text-center mt-2.5 max-w-md text-slate-400 leading-relaxed">
                        Querying global databases for "{litSearch}". Our BioNLP scraper will index matching abstracts, extract biological targets (proteins), pathways, and molecular causal mechanisms into local SQLite vector cache on-the-fly.
                      </span>
                    </div>
                  ) : hasSearchedScholar ? (
                    
                    /* Two column workspace: Left Column (60% width) for online papers, Right Column (40% width) for target/pathway insights */
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start select-text">
                      
                      {/* Left: Publications Feed */}
                      <div className="lg:col-span-7 space-y-4">
                        <div className="flex items-center justify-between border-b border-white/5 pb-2 mb-2">
                          <span className="text-[11px] text-slate-400 font-black uppercase tracking-wider">Scholar Publications Feed ({onlinePapers.length} articles)</span>
                          <span className="text-[10px] bg-brand/10 text-brand px-2 py-0.5 rounded border border-brand/20 font-black tracking-widest uppercase">Auto-Indexed</span>
                        </div>

                        {onlinePapers.length === 0 ? (
                          <div className="text-slate-500 text-xs py-12 text-center bg-slate-900/10 border border-white/5 rounded-xl">
                            No articles found on global scholar for "{litSearch}".
                          </div>
                        ) : (
                          <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 scrollbar-thin">
                            {onlinePapers.map((paper, idx) => {
                              const title = paper.metadata?.title || paper.text || "Scientific Publication";
                              const authors = paper.metadata?.authors || "Lead Researchers";
                              const journal = paper.metadata?.journal || "PubMed Central";
                              const year = paper.metadata?.published_year || paper.metadata?.year || 2026;
                              const url = paper.metadata?.url || "";
                              const similarity = paper.similarity || 0;

                              return (
                                <div key={idx} className="bg-slate-900/30 border border-white/5 hover:border-white/10 rounded-xl p-5 hover:bg-slate-900/50 transition-all">
                                  <div className="flex items-center justify-between mb-2">
                                    <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 uppercase tracking-wider">
                                      Scholar Publication #{idx + 1}
                                    </span>
                                    <span className="text-xs font-black text-slate-500 uppercase tracking-wider">
                                      Similarity Score: <span className="text-brand">{(similarity * 100).toFixed(0)}%</span>
                                    </span>
                                  </div>
                                  <h4 className="text-sm font-black text-white leading-snug">{title}</h4>
                                  <p className="text-xs text-slate-400 mt-2 line-clamp-3 leading-relaxed font-semibold italic">{paper.text}</p>
                                  
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3 pt-3 border-t border-white/5 text-[11px] text-slate-400">
                                    <div>
                                      <span className="block uppercase text-[10px] text-slate-500 font-bold mb-0.5">Authors</span>
                                      <span className="text-slate-300 font-extrabold block truncate" title={authors}>{authors}</span>
                                    </div>
                                    <div>
                                      <span className="block uppercase text-[10px] text-slate-500 font-bold mb-0.5">Journal</span>
                                      <span className="text-slate-300 font-extrabold block truncate" title={journal}>{journal}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                      <div>
                                        <span className="block uppercase text-[10px] text-slate-500 font-bold mb-0.5">Year</span>
                                        <span className="text-slate-300 font-extrabold block">{year}</span>
                                      </div>
                                      {url && (
                                        <a 
                                          href={url} 
                                          target="_blank" 
                                          rel="noopener noreferrer" 
                                          className="text-brand hover:underline font-black flex items-center gap-0.5 text-xs self-end mb-0.5"
                                        >
                                          Read ↗
                                        </a>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Right: Extracted Biological Insights (Targets & Pathways) */}
                      <div className="lg:col-span-5 space-y-6">
                        {/* Targets card */}
                        <div className="bg-[#090b0e] border border-white/5 rounded-2xl p-5 shadow">
                          <h4 className="text-xs font-black uppercase text-slate-200 flex items-center gap-2 mb-4">
                            <Target size={14} className="text-purple-400" />
                            Extracted Target Proteins
                          </h4>
                          {onlineTargets.length === 0 ? (
                            <div className="text-slate-500 text-xs py-6 text-center italic">No target proteins extracted. Try searching biological concepts.</div>
                          ) : (
                            <div className="space-y-3.5">
                              {onlineTargets.map((tgt, idx) => {
                                const canonicalName = tgt.metadata?.canonical_name || tgt.text.split(".")[0] || "Target Protein";
                                const confidence = tgt.metadata?.confidence || tgt.similarity || 0.85;
                                return (
                                  <div key={idx} className="border-b border-white/5 last:border-b-0 pb-3 last:pb-0">
                                    <div className="flex items-center justify-between mb-1.5">
                                      <span className="text-xs font-extrabold text-slate-100">{canonicalName}</span>
                                      <span className="text-[10px] bg-purple-500/10 text-purple-400 border border-purple-500/20 px-2 py-0.5 rounded uppercase font-extrabold">
                                        Conf: {(confidence * 100).toFixed(0)}%
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-slate-400 leading-relaxed font-semibold">{tgt.text}</p>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Pathways card */}
                        <div className="bg-[#090b0e] border border-white/5 rounded-2xl p-5 shadow">
                          <h4 className="text-xs font-black uppercase text-slate-200 flex items-center gap-2 mb-4">
                            <GitBranch size={14} className="text-indigo-400" />
                            Active Intracellular Pathways
                          </h4>
                          {onlinePathways.length === 0 ? (
                            <div className="text-slate-500 text-xs py-6 text-center italic">No pathway concepts extracted.</div>
                          ) : (
                            <div className="space-y-3.5">
                              {onlinePathways.map((path, idx) => {
                                const canonicalName = path.metadata?.canonical_name || path.text.split(".")[0] || "Pathway";
                                const confidence = path.metadata?.confidence || path.similarity || 0.80;
                                return (
                                  <div key={idx} className="border-b border-white/5 last:border-b-0 pb-3 last:pb-0">
                                    <div className="flex items-center justify-between mb-1.5">
                                      <span className="text-xs font-extrabold text-slate-100">{canonicalName}</span>
                                      <span className="text-[10px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded uppercase font-extrabold">
                                        Score: {(confidence * 100).toFixed(0)}%
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-slate-400 leading-relaxed font-semibold">{path.text}</p>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                      </div>

                    </div>
                  ) : (
                    
                    /* Original Fallback: Indexed literature surveillance overview list */
                    <div className="space-y-4">
                      <div className="bg-slate-900/20 border border-white/5 p-4.5 rounded-xl text-xs md:text-sm text-slate-400 leading-relaxed select-none">
                        <span className="font-extrabold uppercase text-slate-200 block mb-1">Scholar Surveillance Mode</span>
                        Type any keyword in the search box (e.g. <span className="text-brand font-black select-all cursor-pointer" onClick={() => setLitSearch("induced pluripotent stem cells")}>"induced pluripotent stem cells"</span>) and hit **Search Online** to fetch live-scraped PubMed results and BioNLP extracted pathways/targets. Currently displaying the local offline library cache.
                      </div>

                      <div className="flex items-center justify-between border-b border-white/5 pb-2 mb-2 select-none">
                        <span className="text-[11px] text-slate-400 font-black uppercase tracking-wider">Local Surveillance Library ({filteredLiterature.length} Papers)</span>
                      </div>

                      {filteredLiterature.length === 0 ? (
                        <div className="text-center text-xs text-slate-500 py-16">No publications matched your surveillance search.</div>
                      ) : (
                        <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 scrollbar-thin select-text">
                          {filteredLiterature.map(({ lit, event }, idx) => (
                            <div key={idx} className="bg-slate-900/30 border border-white/5 hover:border-white/10 rounded-xl p-5 hover:bg-slate-900/50 transition-all">
                              <div className="flex flex-wrap items-center justify-between gap-2.5 mb-2.5">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="px-2 py-0.5 rounded text-xs font-extrabold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 uppercase tracking-wider">
                                    Paper #{idx + 1}
                                  </span>
                                  <span className="px-2 py-0.5 rounded text-xs font-extrabold bg-white/5 text-slate-400 border border-white/5 uppercase tracking-wider">
                                    Event Category: {event.category}
                                  </span>
                                </div>
                                
                                <div className="flex items-center gap-3">
                                  {lit.pmid && (
                                    <span className="text-xs text-slate-400 font-extrabold">
                                      PMID: <span className="text-slate-200 select-all font-mono">{lit.pmid}</span>
                                    </span>
                                  )}
                                  {lit.doi ? (
                                    <a 
                                      href={`https://doi.org/${lit.doi}`} 
                                      target="_blank" 
                                      rel="noopener noreferrer"
                                      className="text-xs text-brand hover:text-brand-light font-black uppercase tracking-wider flex items-center gap-0.5 transition-colors"
                                    >
                                      DOI Direct Link <ExternalLink size={10} />
                                    </a>
                                  ) : (
                                    lit.url && (
                                      <a 
                                        href={lit.url} 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="text-xs text-sky-400 hover:text-sky-300 font-black uppercase tracking-wider flex items-center gap-0.5 transition-colors"
                                      >
                                        PubMed Link <ExternalLink size={10} />
                                      </a>
                                    )
                                  )}
                                </div>
                              </div>

                              <h4 className="text-sm font-black text-white leading-snug">{lit.title}</h4>
                              
                              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mt-3.5 pt-3.5 border-t border-white/5 text-xs text-slate-400">
                                <div>
                                  <span className="block uppercase text-xs text-slate-500 font-bold mb-0.5">Authors</span>
                                  <span className="text-slate-300 font-extrabold block truncate" title={lit.authors}>{lit.authors || 'N/A'}</span>
                                </div>
                                <div>
                                  <span className="block uppercase text-xs text-slate-500 font-bold mb-0.5">Journal</span>
                                  <span className="text-slate-300 font-extrabold block truncate" title={lit.journal}>{lit.journal || 'N/A'}</span>
                                </div>
                                <div>
                                  <span className="block uppercase text-xs text-slate-500 font-bold mb-0.5">Year</span>
                                  <span className="text-slate-300 font-extrabold block">{lit.year || 'N/A'}</span>
                                </div>
                                <div>
                                  <span className="block uppercase text-xs text-slate-500 font-bold mb-0.5">Mapped Discovery Context</span>
                                  <button 
                                    onClick={() => setSelectedEvent(event)}
                                    className="text-brand hover:underline font-extrabold text-left block truncate w-full"
                                    title={`Click to review context: ${event.title}`}
                                  >
                                    {event.title}
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </div>

      </div>

      {/* ── 4. DETAILED LITERATURE PREVIEW DRAWER (PAPER PREVIEWS) ───────────────── */}
      <AnimatePresence>
        {selectedEvent && (
          <>
            {/* Dark blur backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedEvent(null)}
              className="fixed inset-0 bg-black backdrop-blur-sm z-[999]"
            />

            {/* Slide-out drawer panel */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="fixed right-0 top-0 bottom-0 w-full sm:w-[500px] md:w-[600px] bg-[#0c0e12] border-l border-white/10 z-[1000] shadow-2xl p-6 overflow-y-auto scrollbar-thin select-none"
            >
              {/* Top sticky header buttons */}
              <div className="flex items-center justify-between border-b border-white/5 pb-4 mb-6 sticky top-0 bg-[#0c0e12] z-10 select-none">
                <span className="text-xs text-brand font-black uppercase tracking-widest flex items-center gap-1.5">
                  <FileText size={13} />
                  Biomedical Evidence Matrix
                </span>
                
                <button
                  onClick={() => setSelectedEvent(null)}
                  className="w-8 h-8 rounded-full bg-slate-900 border border-white/5 text-slate-400 hover:text-white flex items-center justify-center hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>

              {/* Category-specific banner background */}
              {(() => {
                const { bg: catBg, badge: catBadge, icon: Icon } = getCategoryStyles(selectedEvent.category);
                return (
                  <div className="mb-6 select-none">
                    <span className={`px-2.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider border ${catBg} inline-flex items-center gap-1 mb-3`}>
                      <Icon size={10} />
                      {catBadge}
                    </span>
                    <h2 className="text-xl font-black text-white leading-snug">{selectedEvent.title}</h2>
                    <div className="flex items-center gap-3.5 mt-2.5 text-xs text-slate-500 font-bold uppercase">
                      <span className="flex items-center gap-1"><Calendar size={11} /> Published: {selectedEvent.date}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1"><ThumbsUp size={11} className="text-emerald-400" /> Confidence: {(selectedEvent.confidence * 100).toFixed(0)}%</span>
                    </div>
                  </div>
                );
              })()}

              {/* Main Content Layout */}
              <div className="space-y-6">
                
                {/* 1. Main mechanistic abstract */}
                <div className="bg-[#090b0e] border border-white/5 rounded-xl p-4.5">
                  <h4 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-2">Scientific Overview & Abstract</h4>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {selectedEvent.description}
                  </p>
                </div>

                {/* 2. Custom detail boxes depending on categories */}
                
                {/* Category A: CONTRADICTIONS DETAIL */}
                {selectedEvent.category === 'contradiction' && (
                  <div className="space-y-4">
                    <div className="bg-rose-500/5 border border-rose-500/20 rounded-xl p-4.5 relative overflow-hidden">
                      <div className="absolute top-2 right-2 w-16 h-16 bg-rose-500/10 rounded-full blur-2xl pointer-events-none" />
                      <h4 className="text-xs font-black uppercase text-rose-400 flex items-center gap-1.5 mb-2.5">
                        <ShieldAlert size={14} className="animate-pulse" />
                        Disputed Targets & Conflict Parameters
                      </h4>

                      <div className="grid grid-cols-2 gap-4 text-xs font-extrabold mt-3 border-b border-white/5 pb-3">
                        <div>
                          <span className="text-slate-500 uppercase text-[10px] block">Contradiction Type</span>
                          <span className="text-slate-200 mt-0.5 block">{selectedEvent.metadata.contradiction_type}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 uppercase text-[10px] block">Clinical Alert Index</span>
                          <span className="text-rose-400 mt-0.5 block">{selectedEvent.metadata.clinical_danger_score}</span>
                        </div>
                      </div>

                      <div className="mt-3.5">
                        <span className="text-slate-500 font-extrabold uppercase text-[11px] block tracking-wide">Target Protein Under Dispute</span>
                        <span className="text-white font-extrabold block text-xs mt-0.5">{selectedEvent.metadata.disputed_target}</span>
                      </div>
                    </div>

                    {/* Resolution Panel */}
                    <div className="bg-indigo-500/5 border border-indigo-500/20 rounded-xl p-4.5">
                      <h4 className="text-xs font-black uppercase text-indigo-400 flex items-center gap-1.5 mb-2">
                        <Sparkles size={14} className="text-indigo-400 animate-pulse" />
                        Engineered Resolution & Scheduling
                      </h4>
                      <p className="text-sm text-slate-300 leading-relaxed">
                        {selectedEvent.metadata.resolution}
                      </p>
                    </div>
                  </div>
                )}

                {/* Category B: PROTEIN INTERACTIONS DETAIL */}
                {selectedEvent.category === 'interaction' && (
                  <div className="bg-blue-500/5 border border-blue-500/20 rounded-xl p-4.5 relative overflow-hidden">
                    <h4 className="text-xs font-black uppercase text-blue-400 flex items-center gap-1.5 mb-2.5">
                      <Network size={14} />
                      Physical Interaction Parameters
                    </h4>
                    
                    <div className="grid grid-cols-2 gap-4 text-xs border-b border-white/5 pb-3.5 mb-3.5 select-text">
                      <div>
                        <span className="text-slate-500 uppercase text-[10px] font-bold block">Source Complex</span>
                        <span className="text-slate-100 font-extrabold mt-0.5 block">{selectedEvent.metadata.source_protein}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 uppercase text-[10px] font-bold block">Interacting Node</span>
                        <span className="text-slate-100 font-extrabold mt-0.5 block">{selectedEvent.metadata.target_protein}</span>
                      </div>
                    </div>

                    <div className="space-y-2.5 text-xs font-extrabold">
                      <div>
                        <span className="text-slate-500 uppercase text-[10px] block">Interaction Style</span>
                        <span className="text-slate-200 mt-0.5 block">{selectedEvent.metadata.interaction_type}</span>
                      </div>
                      <div className="pt-2">
                        <span className="text-slate-500 uppercase text-[10px] block">Detection Verification Method</span>
                        <span className="text-brand mt-0.5 block">{selectedEvent.metadata.detection_method}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Category C: DRUG REPURPOSING DETAIL */}
                {selectedEvent.category === 'repurposing' && (
                  <div className="bg-cyan-500/5 border border-cyan-500/20 rounded-xl p-4.5">
                    <h4 className="text-xs font-black uppercase text-cyan-400 flex items-center gap-1.5 mb-3">
                      <CompassIcon size={14} className="text-cyan-400" />
                      Predicted Repurposing Match
                    </h4>

                    <div className="grid grid-cols-3 gap-3 text-xs font-extrabold mb-4 select-text">
                      <div className="bg-[#090b0e] p-2 rounded border border-white/5">
                        <span className="text-slate-500 uppercase text-[10px] block">Therapeutic Agent</span>
                        <span className="text-slate-200 mt-0.5 block">{selectedEvent.metadata.drug}</span>
                      </div>
                      <div className="bg-[#090b0e] p-2 rounded border border-white/5">
                        <span className="text-slate-500 uppercase text-[10px] block">Approved Indication</span>
                        <span className="text-slate-400 mt-0.5 block truncate" title={selectedEvent.metadata.original_indication}>{selectedEvent.metadata.original_indication}</span>
                      </div>
                      <div className="bg-[#090b0e] p-2 rounded border border-white/5">
                        <span className="text-slate-500 uppercase text-[10px] block">New Target Pathology</span>
                        <span className="text-cyan-400 mt-0.5 block truncate" title={selectedEvent.metadata.new_indication}>{selectedEvent.metadata.new_indication}</span>
                      </div>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div>
                        <span className="text-slate-500 font-extrabold uppercase text-[10px] block">Repurposing Score</span>
                        <span className="text-white font-extrabold mt-0.5 block text-sm">{selectedEvent.metadata.repurposing_score} (Engine Target Match)</span>
                      </div>
                      <div className="pt-2">
                        <span className="text-slate-500 font-bold uppercase text-[10px] block">Pathway Rationale & Mechanism</span>
                        <span className="text-slate-300 block leading-relaxed mt-0.5">{selectedEvent.metadata.mechanism}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Category D: CLINICAL TRIALS DETAIL */}
                {selectedEvent.category === 'trial' && (
                  <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-4.5 relative overflow-hidden">
                    <h4 className="text-xs font-black uppercase text-amber-400 flex items-center gap-1.5 mb-3">
                      <Award size={14} className="text-amber-400" />
                      Clinical Study Information
                    </h4>

                    <div className="grid grid-cols-2 gap-3.5 text-xs font-extrabold mb-4 select-text">
                      <div className="bg-[#090b0e] p-2 rounded border border-white/5">
                        <span className="text-slate-500 uppercase text-[10px] block">ClinicalTrials.gov ID</span>
                        <span className="text-brand font-black mt-0.5 block select-text">{selectedEvent.metadata.trial_id}</span>
                      </div>
                      <div className="bg-[#090b0e] p-2 rounded border border-white/5">
                        <span className="text-slate-500 uppercase text-[10px] block">Trial Protocol Phase</span>
                        <span className="text-amber-400 mt-0.5 block">{selectedEvent.metadata.phase}</span>
                      </div>
                    </div>

                    <div className="space-y-2.5 text-xs">
                      <div>
                        <span className="text-slate-500 font-extrabold uppercase text-[10px] block">Study Enrollment Status</span>
                        <span className="text-white font-extrabold mt-0.5 block">{selectedEvent.metadata.status}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-3 pt-2">
                        <div>
                          <span className="text-slate-500 font-extrabold uppercase text-[10px] block">Cohort Size</span>
                          <span className="text-slate-200 mt-0.5 block">{selectedEvent.metadata.enrollment || '3,000 subjects'}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 font-extrabold uppercase text-[10px] block">Sponsors & Lead Institutions</span>
                          <span className="text-slate-200 mt-0.5 block truncate" title={selectedEvent.metadata.sponsor}>{selectedEvent.metadata.sponsor}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Category E: DISCOVERIES & TARGETS METADATA */}
                {(selectedEvent.category === 'discovery' || selectedEvent.category === 'target') && (
                  <div className="bg-slate-900/40 border border-white/5 rounded-xl p-4.5">
                    <h4 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-3.5">MAPPED PATHWAY INTERACTION SPECIFICATIONS</h4>
                    
                    <div className="grid grid-cols-2 gap-3.5 text-xs font-extrabold">
                      {Object.entries(selectedEvent.metadata).map(([key, val]) => (
                        <div key={key} className="bg-white/[0.01] border border-white/5 rounded p-2.5 select-text">
                          <span className="text-slate-500 uppercase text-[10px] block tracking-wide">{key.replace('_', ' ')}</span>
                          <span className="text-slate-200 mt-0.5 block truncate" title={String(val)}>
                            {Array.isArray(val) ? val.join(', ') : String(val)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 3. Primary supporting publications */}
                <div className="space-y-3.5">
                  <h4 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-1 mb-1 select-none">
                    <BookOpen size={11} className="text-brand" />
                    Primary Publications & PubMed Reference Lists
                  </h4>
                  
                  {selectedEvent.supporting_literature.map((lit, idx) => (
                    <div key={idx} className="bg-slate-950/80 border border-white/5 hover:border-white/10 rounded-xl p-4.5 transition-colors select-text">
                      <div className="flex items-start justify-between mb-2">
                        <span className="px-2 py-0.2 rounded text-[10px] font-extrabold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 uppercase tracking-widest select-none">
                          Citation #{idx + 1}
                        </span>
                        
                        {/* PubMed external anchor link */}
                        {lit.url && (
                          <a 
                            href={lit.url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-xs text-brand hover:text-brand-light font-extrabold uppercase tracking-widest flex items-center gap-0.5 transition-colors select-none"
                          >
                            PubMed Index
                            <ExternalLink size={10} />
                          </a>
                        )}
                      </div>

                      <h5 className="text-sm font-black text-slate-200 leading-snug">{lit.title}</h5>
                      
                      <div className="mt-2.5 pt-2 border-t border-white/5 grid grid-cols-2 md:grid-cols-5 gap-2 text-xs font-bold text-slate-500">
                        <div>
                          <span className="block uppercase text-[10px]">Authors</span>
                          <span className="text-slate-400 block truncate" title={lit.authors}>{lit.authors || 'N/A'}</span>
                        </div>
                        <div>
                          <span className="block uppercase text-[10px]">Journal</span>
                          <span className="text-slate-400 block truncate" title={lit.journal}>{lit.journal || 'N/A'}</span>
                        </div>
                        <div>
                          <span className="block uppercase text-[10px]">Year</span>
                          <span className="text-slate-400 block">{lit.year || 'N/A'}</span>
                        </div>
                        <div>
                          <span className="block uppercase text-[10px]">PubMed ID</span>
                          <span className="text-slate-400 block select-all font-mono">{lit.pmid || 'N/A'}</span>
                        </div>
                        <div>
                          <span className="block uppercase text-[10px]">Direct Link</span>
                          {lit.doi ? (
                            <a 
                              href={`https://doi.org/${lit.doi}`} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-brand hover:text-brand-light block truncate font-mono flex items-center gap-0.5 transition-colors"
                              title={`Direct DOI: ${lit.doi}`}
                            >
                              DOI Link <ExternalLink size={8} className="inline flex-shrink-0" />
                            </a>
                          ) : (
                            <a 
                              href={`https://search.crossref.org/?q=${encodeURIComponent(lit.title)}`} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-slate-400 hover:text-slate-300 block truncate flex items-center gap-0.5 transition-colors"
                              title="Search paper on Crossref"
                            >
                              Crossref <ExternalLink size={8} className="inline flex-shrink-0" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* advice notice */}
                <div className="flex items-start gap-2 text-xs text-slate-500 bg-[#090b0e] border border-white/5 rounded-xl p-3.5 select-none">
                  <HelpCircle size={14} className="text-brand shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    This evidence matrix displays primary indexing harvested asynchronously via the Pharmix parsing engine. Relationships can be manually loaded, analyzed, and synthesized by entering compound tags directly in the primary Hypothesis Generation tab.
                  </p>
                </div>

              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

    </div>
  );
}

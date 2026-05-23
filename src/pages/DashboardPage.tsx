import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { 
  Database, Activity, Compass, Layers, Search, Share2, BookOpen, FileText, 
  ArrowRight, ShieldCheck, RefreshCw, Cpu, Award, Zap
} from 'lucide-react';
import ScientificCard from '../components/ScientificCard';
import DataSourceBadge from '../components/DataSourceBadge';
import SyncStatusIndicator from '../components/SyncStatusIndicator';
import { fetchTrendingMetrics, fetchRadarEvents, RadarEvent, TrendingMetrics } from '../services/radarService';
import { fetchVectorDiagnostics, VectorDiagnostics } from '../services/vectorSearchService';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [trending, setTrending] = useState<TrendingMetrics | null>(null);
  const [recentEvents, setRecentEvents] = useState<RadarEvent[]>([]);
  const [vectorDiag, setVectorDiag] = useState<VectorDiagnostics | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  async function loadTelemetry() {
    setLoading(true);
    try {
      const [tData, rEvents, vDiag] = await Promise.all([
        fetchTrendingMetrics(),
        fetchRadarEvents({ limit: 4 } as any),
        fetchVectorDiagnostics()
      ]);
      setTrending(tData);
      setRecentEvents(rEvents.slice(0, 4));
      setVectorDiag(vDiag);
    } catch (err) {
      console.error("[Dashboard Load Error]", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTelemetry();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadTelemetry();
    setRefreshing(false);
  };

  const workspaceHops = [
    { path: '/analyzer', label: 'Drug Analyzer', desc: 'Map multi-site binding cascades.', color: 'border-brand/20 text-brand bg-brand/5 hover:border-brand/40', icon: Activity },
    { path: '/repurpose', label: 'Repurpose Explorer', desc: 'Scan compound opportunities.', color: 'border-amber-500/20 text-amber-400 bg-amber-500/5 hover:border-amber-500/40', icon: Compass },
    { path: '/transcriptomics', label: 'Transcriptomic Lab', desc: 'Align signature reversibility.', color: 'border-emerald-500/20 text-emerald-400 bg-emerald-500/5 hover:border-emerald-500/40', icon: Layers },
    { path: '/semantic-search', label: 'Semantic Search', desc: 'Discover vector correlations.', color: 'border-cyan-500/20 text-cyan-400 bg-cyan-500/5 hover:border-cyan-500/40', icon: Search },
    { path: '/hypothesis', label: 'Hypothesis Engine', desc: 'Generate explainable rationale.', color: 'border-purple-500/20 text-purple-400 bg-purple-500/5 hover:border-purple-500/40', icon: Share2 },
    { path: '/workspaces', label: 'Research Folders', desc: 'Manage project portfolios.', color: 'border-slate-500/20 text-slate-400 bg-slate-500/5 hover:border-slate-500/40', icon: BookOpen }
  ];

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 select-none">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-6">
        <div>
          <h2 className="page-title">
            Platform Telemetry
          </h2>
          <p className="text-xs text-slate-500 font-extrabold uppercase tracking-widest mt-2">
            Central Command & Scientific Surveillance Dashboard
          </p>
        </div>
        <div className="flex items-center gap-3">
          <SyncStatusIndicator compact className="hidden md:block" />
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="self-start md:self-auto h-11 px-5 border border-white/5 rounded-xl bg-[#0b0d10] hover:bg-white/5 text-xs font-black uppercase tracking-widest cursor-pointer text-slate-400 hover:text-white transition-all flex items-center gap-2.5"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            Refresh Stats
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-24 text-center space-y-4 animate-pulse">
          <div className="inline-block p-4 rounded-full bg-brand/5">
            <Zap size={24} className="text-brand animate-bounce" />
          </div>
          <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">
            Aggregating platform diagnostics...
          </p>
        </div>
      ) : (
        <>
          {/* ── Diagnostics Metric Panels ── */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="premium-card p-6 select-none">
              <span className="text-[11px] font-black text-slate-500 uppercase tracking-widest block mb-1.5">
                Vector Indexes
              </span>
              <div className="metric-value leading-none mt-2.5">
                {vectorDiag?.total_documents || 0}
              </div>
              <span className="text-[10px] font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-1 rounded mt-3.5 inline-block uppercase tracking-widest">
                SQLite Persistent
              </span>
            </div>

            <div className="premium-card p-6 select-none">
              <span className="text-[11px] font-black text-slate-500 uppercase tracking-widest block mb-1.5">
                Active Discoveries
              </span>
              <div className="metric-value leading-none mt-2.5">
                {trending?.metrics.discoveries || 0}
              </div>
              <span className="text-[10px] font-black text-brand bg-brand/10 border border-brand/20 px-2 py-1 rounded mt-3.5 inline-block uppercase tracking-widest">
                Surveillance Active
              </span>
            </div>

            <div className="premium-card p-6 select-none">
              <span className="text-[11px] font-black text-slate-500 uppercase tracking-widest block mb-1.5">
                Toxicity Contradictions
              </span>
              <div className="metric-value text-rose-400 leading-none mt-2.5">
                {trending?.metrics.contradiction_alerts || 0}
              </div>
              <span className="text-[10px] font-black text-rose-400 bg-rose-500/10 border border-rose-500/20 px-2 py-1 rounded mt-3.5 inline-block uppercase tracking-widest">
                Safety Alerts
              </span>
            </div>

            <div className="premium-card p-6 select-none">
              <span className="text-[11px] font-black text-slate-500 uppercase tracking-widest block mb-1.5">
                Protein Interactions
              </span>
              <div className="metric-value text-cyan-400 leading-none mt-2.5">
                {trending?.metrics.protein_interactions || 0}
              </div>
              <span className="text-[10px] font-black text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2 py-1 rounded mt-3.5 inline-block uppercase tracking-widest">
                Neo4j Indexed
              </span>
            </div>
          </div>

          {/* ── Workspace Hops & Surveillance Split ── */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Quick Access Channels */}
            <div className="lg:col-span-2 space-y-6">
              <h3 className="text-sm font-black text-white uppercase tracking-wider">
                Analytical Channels
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {workspaceHops.map((hop, idx) => {
                  const Icon = hop.icon;
                  return (
                    <div
                      key={idx}
                      onClick={() => navigate(hop.path)}
                      className={`relative overflow-hidden border rounded-2xl p-6 cursor-pointer transition-all hover:-translate-y-0.5 select-none ${hop.color}`}
                    >
                      <div className="flex items-center gap-4 mb-3">
                        <Icon size={18} />
                        <h4 className="text-xs font-black uppercase tracking-wider">
                          {hop.label}
                        </h4>
                      </div>
                      <p className="text-[12px] md:text-xs text-slate-400 font-semibold leading-relaxed">
                        {hop.desc}
                      </p>
                      <div className="absolute right-4 bottom-4 opacity-0 hover:opacity-100 transition-opacity">
                        <ArrowRight size={14} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Radar Activity feed */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-white uppercase tracking-wider">
                  Literature Surveillance
                </h3>
                <button
                  onClick={() => navigate('/radar')}
                  className="px-3 py-1 bg-brand/10 hover:bg-brand/20 border border-brand/35 text-brand text-[9px] font-black uppercase tracking-widest rounded-lg transition-all cursor-pointer flex items-center gap-1 shadow"
                >
                  View Radar <ArrowRight size={10} />
                </button>
              </div>
              <div className="space-y-4 max-h-[440px] overflow-y-auto pr-1 scrollbar-thin">
                {recentEvents.map((evt) => (
                  <div
                    key={evt.id}
                    className="p-5 bg-[#0b0d10]/40 border border-white/5 rounded-xl flex items-start gap-4.5 select-none"
                  >
                    <div className="mt-0.5 p-1.5 rounded bg-white/5 text-slate-400 border border-white/5 shrink-0">
                      <Award size={14} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center gap-2">
                        <span className="text-[9px] font-black text-brand uppercase tracking-widest">
                          {evt.category}
                        </span>
                        <span className="text-[8.5px] font-extrabold text-slate-500">
                          {evt.date}
                        </span>
                      </div>
                      <h4 className="text-xs font-black text-white tracking-tight mt-1.5 truncate uppercase">
                        {evt.title}
                      </h4>
                      <p className="text-[11px] text-slate-400 leading-relaxed font-semibold mt-1.5 line-clamp-2">
                        {evt.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

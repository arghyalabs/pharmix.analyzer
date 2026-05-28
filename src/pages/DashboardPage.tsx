import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Database, Activity, Compass, Layers, Search, Share2, BookOpen, FileText, 
  ArrowRight, ShieldCheck, RefreshCw, Cpu, Award, Zap, Plus, Trash2, 
  Sliders, Info, Sparkles, Check, CheckCircle2, ChevronRight, X, ArrowLeft
} from 'lucide-react';
import ScientificCard from '../components/ScientificCard';
import SyncStatusIndicator from '../components/SyncStatusIndicator';
import { fetchTrendingMetrics, fetchRadarEvents, RadarEvent, TrendingMetrics } from '../services/radarService';
import { fetchVectorDiagnostics, VectorDiagnostics } from '../services/vectorSearchService';
import { 
  getFolders, 
  createFolder, 
  deleteFolder, 
  saveEntity,
  WorkspaceFolder 
} from '../services/workspaceService';
import { 
  searchTargets, 
  searchMechanisms, 
  discoverDiseaseRelationships 
} from '../services/vectorSearchService';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [trending, setTrending] = useState<TrendingMetrics | null>(null);
  const [recentEvents, setRecentEvents] = useState<RadarEvent[]>([]);
  const [vectorDiag, setVectorDiag] = useState<VectorDiagnostics | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Projects list
  const [projects, setProjects] = useState<WorkspaceFolder[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(false);

  // Wizard Modal state
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);

  // Wizard Form values
  const [projName, setProjName] = useState('');
  const [projGoal, setProjGoal] = useState('');
  const [projDrug, setProjDrug] = useState('');
  const [projDisease, setProjDisease] = useState('');
  const [projTarget, setProjTarget] = useState('');
  const [projPathway, setProjPathway] = useState('');

  // Phase 2 auto-discovery state
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [suggestedProteins, setSuggestedProteins] = useState<any[]>([]);
  const [suggestedPathways, setSuggestedPathways] = useState<any[]>([]);
  const [hiddenOverlaps, setHiddenOverlaps] = useState<any[]>([]);
  
  // Selected suggestions to import
  const [selectedProteins, setSelectedProteins] = useState<Record<string, boolean>>({});
  const [selectedPathways, setSelectedPathways] = useState<Record<string, boolean>>({});
  
  // Phase 3 Research mode
  const [researchMode, setResearchMode] = useState<'balanced' | 'repurposing' | 'literature' | 'transcriptomics'>('balanced');
  const [creatingProject, setCreatingProject] = useState(false);

  async function loadTelemetryAndProjects() {
    setLoading(true);
    setProjectsLoading(true);
    try {
      const [tData, rEvents, vDiag, foldersList] = await Promise.all([
        fetchTrendingMetrics(),
        fetchRadarEvents({ limit: 4 } as any),
        fetchVectorDiagnostics(),
        getFolders()
      ]);
      setTrending(tData);
      setRecentEvents(rEvents.slice(0, 4));
      setVectorDiag(vDiag);
      setProjects(foldersList);
    } catch (err) {
      console.error("[Dashboard Load Error]", err);
    } finally {
      setLoading(false);
      setProjectsLoading(false);
    }
  }

  useEffect(() => {
    loadTelemetryAndProjects();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadTelemetryAndProjects();
    setRefreshing(false);
  };

  const handleDeleteProject = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this research project workspace? All saved entities, snapshots, and diary progress annotations will be deleted permanently.")) return;
    try {
      await deleteFolder(id);
      setProjects(prev => prev.filter(p => p.id !== id));
    } catch (err) {
      console.error("Project deletion error:", err);
    }
  };

  // Wizard Phase Navigation: Step 1 -> Step 2
  const handleProceedToStep2 = async () => {
    if (!projName.trim()) {
      alert("Please provide a name for this research project.");
      return;
    }
    
    setWizardStep(2);
    setSuggestionsLoading(true);
    try {
      const query = projDrug || projDisease;
      const [proteinsRes, pathwaysRes, overlapsRes] = await Promise.all([
        query ? searchTargets(query, 8) : Promise.resolve([]),
        query ? searchMechanisms(query, 8) : Promise.resolve([]),
        projDrug && projDisease ? discoverDiseaseRelationships(projDrug, projDisease) as any : Promise.resolve({ closest_scientific_overlaps: [] }) as any
      ]);

      setSuggestedProteins(proteinsRes);
      setSuggestedPathways(pathwaysRes);
      setHiddenOverlaps(overlapsRes?.closest_scientific_overlaps || []);

      // Auto-check high scoring suggestions
      const proteinsCheck: Record<string, boolean> = {};
      proteinsRes.forEach((p: any) => {
        proteinsCheck[p.entity_id] = p.composite_score > 0.65;
      });
      setSelectedProteins(proteinsCheck);

      const pathwaysCheck: Record<string, boolean> = {};
      pathwaysRes.forEach((p: any) => {
        pathwaysCheck[p.entity_id] = p.composite_score > 0.65;
      });
      setSelectedPathways(pathwaysCheck);

    } catch (err) {
      console.error("Suggestions retrieval failed:", err);
    } finally {
      setSuggestionsLoading(false);
    }
  };

  // Wizard Finalization: Step 3 -> Launch Project
  const handleLaunchProject = async () => {
    setCreatingProject(true);
    try {
      // 1. Create project in SQLite
      const modeLabel = 
        researchMode === 'repurposing' ? 'Drug Repurposing' :
        researchMode === 'literature' ? 'Literature Mining' :
        researchMode === 'transcriptomics' ? 'Transcriptomic Reversal' : 'Multi-Modal full suite';

      const folderDesc = projGoal || `Translational discovery session targeting ${projDrug} and ${projDisease} indicators.`;
      
      const newProj = await createFolder(
        projName,
        folderDesc,
        projDisease,
        projDrug,
        projTarget,
        projPathway,
        projGoal,
        modeLabel
      );

      // 2. Save checked suggested entities to seed the workspace
      const entitiesToSave: Array<{ type: 'drug' | 'pathway' | 'disease' | 'literature' | 'signature'; id: string; name: string }> = [];
      
      suggestedProteins.forEach(p => {
        if (selectedProteins[p.entity_id]) {
          entitiesToSave.push({ type: 'target' as any, id: p.entity_id, name: p.metadata?.canonical_name || p.entity_id });
        }
      });

      suggestedPathways.forEach(p => {
        if (selectedPathways[p.entity_id]) {
          entitiesToSave.push({ type: 'pathway', id: p.entity_id, name: p.metadata?.canonical_name || p.entity_id });
        }
      });

      // Save each checked node to seed Stage E graph as well!
      for (const e of entitiesToSave) {
        await saveEntity(newProj.id, e.type, e.id, e.name, { source: "AI Auto-Discovery wizard seeding" });
      }

      // 3. Finalize and navigate
      setIsWizardOpen(false);
      resetWizard();
      navigate(`/project/${newProj.id}?stage=0`);
    } catch (err) {
      console.error("Discovery wizard pipeline registration failed:", err);
      alert("Failed to register project workspace. Check database systems configuration.");
    } finally {
      setCreatingProject(false);
    }
  };

  const resetWizard = () => {
    setWizardStep(1);
    setProjName('');
    setProjGoal('');
    setProjDrug('');
    setProjDisease('');
    setProjTarget('');
    setProjPathway('');
    setSuggestedProteins([]);
    setSuggestedPathways([]);
    setHiddenOverlaps([]);
    setSelectedProteins({});
    setSelectedPathways({});
    setResearchMode('balanced');
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 select-none bg-[#07090c] text-slate-100 min-h-screen relative font-sans overflow-x-hidden">
      {/* Background blobs */}
      <div className="absolute top-0 right-1/4 w-[600px] h-[600px] bg-brand/5 rounded-full blur-[140px] pointer-events-none z-0" />
      <div className="absolute bottom-10 left-10 w-[500px] h-[500px] bg-indigo-500/5 rounded-full blur-[140px] pointer-events-none z-0" />

      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-6 relative z-10">
        <div>
          <span className="px-2.5 py-0.5 rounded bg-brand/10 border border-brand/20 text-brand text-[10px] font-black tracking-widest uppercase">
            Systems Biology Core
          </span>
          <h2 className="page-title mt-2">
            Biomedical Command Dashboard
          </h2>
          <p className="text-xs text-slate-550 font-black uppercase mt-1">
            Central Project surveillance & Explainable Discoveries Command Center
          </p>
        </div>
        <div className="flex items-center gap-3">
          <SyncStatusIndicator compact className="hidden md:block" />
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="h-11 px-5 border border-white/5 rounded-xl bg-[#0b0d10] hover:bg-white/5 text-xs font-black uppercase tracking-widest cursor-pointer text-slate-400 hover:text-white transition-all flex items-center gap-2.5"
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
          {/* Telemetry Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
            <div className="premium-card p-6 select-none relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-b from-indigo-500/5 to-transparent pointer-events-none opacity-20" />
              <span className="text-[11px] font-black text-slate-500 uppercase tracking-widest block">
                Knowledge Vectors
              </span>
              <div className="metric-value leading-none mt-2.5 text-indigo-400">
                {vectorDiag?.total_documents || 0}
              </div>
              <span className="text-[10px] font-bold text-slate-450 uppercase tracking-widest mt-2 block">
                Local PMC abstracts
              </span>
            </div>

            <div className="premium-card p-6 select-none relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-b from-brand/5 to-transparent pointer-events-none opacity-20" />
              <span className="text-[11px] font-black text-slate-500 uppercase tracking-widest block">
                Active Projects
              </span>
              <div className="metric-value leading-none mt-2.5 text-brand">
                {projects.length}
              </div>
              <span className="text-[10px] font-bold text-slate-450 uppercase tracking-widest mt-2 block">
                Saved active workspaces
              </span>
            </div>

            <div className="premium-card p-6 select-none relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-b from-rose-500/5 to-transparent pointer-events-none opacity-20" />
              <span className="text-[11px] font-black text-slate-500 uppercase tracking-widest block">
                Contradictions Flagged
              </span>
              <div className="metric-value text-rose-450 leading-none mt-2.5">
                {trending?.metrics.contradiction_alerts || 0}
              </div>
              <span className="text-[10px] font-bold text-slate-450 uppercase tracking-widest mt-2 block">
                Clinical safety overlaps
              </span>
            </div>

            <div className="premium-card p-6 select-none relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-b from-emerald-500/5 to-transparent pointer-events-none opacity-20" />
              <span className="text-[11px] font-black text-slate-500 uppercase tracking-widest block">
                Protein Interactions
              </span>
              <div className="metric-value text-emerald-400 leading-none mt-2.5">
                {trending?.metrics.protein_interactions || 0}
              </div>
              <span className="text-[10px] font-bold text-slate-450 uppercase tracking-widest mt-2 block">
                Neo4j Graph indexes
              </span>
            </div>
          </div>

          {/* Project workspaces split & surveillance feed */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 relative z-10 items-start">
            
            {/* LEFT Column (2/3): Persistent discovery projects */}
            <div className="lg:col-span-2 space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <BookOpen size={16} className="text-brand" />
                  Active Discovery Portfolios
                </h3>
                
                <button
                  onClick={() => setIsWizardOpen(true)}
                  className="px-4 py-2.5 rounded-xl bg-brand hover:bg-brand/90 text-white text-xs font-black uppercase tracking-widest transition-all cursor-pointer flex items-center gap-1.5 shadow-lg shadow-brand/10 hover:shadow-brand/25"
                >
                  <Plus size={14} />
                  Start New Project
                </button>
              </div>

              {/* Project workspace grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {projects.map((proj) => (
                  <div
                    key={proj.id}
                    onClick={() => navigate(`/project/${proj.id}?stage=${proj.active_stage || 0}`)}
                    className="premium-card bg-[#0b0d10]/50 hover:bg-[#0f1115]/50 border border-white/5 hover:border-brand/20 p-6 flex flex-col justify-between group transition-all duration-300 hover:-translate-y-0.5 cursor-pointer shadow-xl relative overflow-hidden"
                  >
                    <div className="absolute top-0 right-0 w-[120px] h-[120px] bg-brand/5 rounded-full blur-[50px] pointer-events-none" />
                    
                    <div>
                      <div className="flex items-center justify-between mb-3 select-none">
                        <span className="px-2 py-0.5 rounded text-[9.5px] font-black uppercase tracking-wider bg-brand/10 text-brand border border-brand/20">
                          {proj.research_mode || "Multi-Modal"}
                        </span>
                        <span className="text-[9.5px] text-slate-500 font-extrabold uppercase">
                          STAGE {String.fromCharCode(65 + (proj.active_stage || 0))}
                        </span>
                      </div>

                      <h4 className="text-[14.5px] font-black text-white group-hover:text-brand transition-colors uppercase leading-tight select-text">
                        {proj.name}
                      </h4>
                      <p className="text-xs text-slate-450 mt-1.5 line-clamp-2 select-text font-medium leading-relaxed">
                        {proj.description}
                      </p>

                      {/* Parameter tags */}
                      <div className="flex flex-wrap gap-2.5 mt-4 select-none">
                        {proj.drug && (
                          <span className="text-[9px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/10 px-2 py-0.5 rounded font-black uppercase tracking-wide">
                            {proj.drug}
                          </span>
                        )}
                        {proj.disease && (
                          <span className="text-[9px] bg-rose-500/10 text-rose-400 border border-rose-500/10 px-2 py-0.5 rounded font-black uppercase tracking-wide">
                            {proj.disease}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="border-t border-white/5 mt-5 pt-3.5 flex items-center justify-between select-none">
                      <span className="text-[9.5px] text-slate-500 font-bold uppercase tracking-wider">
                        Created: {proj.created_at ? proj.created_at.split('T')[0] : '2026-05-23'}
                      </span>
                      
                      <div className="flex items-center gap-3">
                        <button
                          onClick={(e) => handleDeleteProject(proj.id, e)}
                          className="p-2 text-slate-500 hover:text-rose-400 cursor-pointer rounded hover:bg-white/5 transition-all"
                          title="Delete research project permanently"
                        >
                          <Trash2 size={13} />
                        </button>
                        <span className="text-xs text-brand font-black uppercase tracking-wider flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform">
                          RESUME <ChevronRight size={12} />
                        </span>
                      </div>
                    </div>
                  </div>
                ))}

                {projects.length === 0 && (
                  <div className="col-span-2 py-16 text-center border border-dashed border-white/8 rounded-2xl bg-white/[0.01] select-none">
                    <BookOpen size={32} className="text-slate-650 mb-3 mx-auto" />
                    <span className="font-extrabold uppercase tracking-widest text-slate-400 block mb-1">No Portfolios Found</span>
                    <span className="text-xs text-slate-550 max-w-sm mx-auto block leading-relaxed font-bold">
                      Click "Start New Project" above to initialize a guided, publication-grade explainable discovery pipeline.
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT Column (1/3): Literature surveillance events */}
            <div className="space-y-6">
              <div className="flex items-center justify-between select-none">
                <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Activity size={16} className="text-brand animate-pulse" />
                  Surveillance Surveillance
                </h3>
                <span className="text-[9px] bg-slate-900 border border-white/5 px-2 py-0.5 rounded text-slate-550 font-black uppercase">
                  surveillance feed
                </span>
              </div>

              <div className="space-y-4 max-h-[440px] overflow-y-auto pr-1 scrollbar-thin select-text">
                {recentEvents.map((evt) => (
                  <div
                    key={evt.id}
                    className="p-5 bg-[#0b0d10]/40 border border-white/5 rounded-xl flex items-start gap-4 flex-shrink-0"
                  >
                    <div className="mt-0.5 p-1.5 rounded bg-white/5 text-slate-450 border border-white/5 shrink-0">
                      <Award size={14} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center gap-2 text-[9px] font-black uppercase tracking-wider select-none">
                        <span className="text-brand">{evt.category}</span>
                        <span className="text-slate-550">{evt.date}</span>
                      </div>
                      <h4 className="text-xs font-black text-white mt-1.5 truncate uppercase">
                        {evt.title}
                      </h4>
                      <p className="text-[11.5px] text-slate-400 leading-relaxed font-semibold mt-1.5 line-clamp-2">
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

      {/* ── HIGHLY STYLIZED GLASSMORPHIC PROJECT CREATION WIZARD ── */}
      <AnimatePresence>
        {isWizardOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="bg-[#0b0d10]/95 border border-white/10 rounded-3xl w-full max-w-4xl overflow-hidden shadow-2xl relative flex flex-col max-h-[90vh]"
            >
              {/* Top border glowing header line */}
              <div className="h-1 w-full bg-gradient-to-r from-brand via-indigo-500 to-emerald-500" />
              
              {/* Wizard Title Bar */}
              <div className="px-8 py-6 border-b border-white/5 flex items-center justify-between select-none shrink-0 bg-[#0f1720]/40">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-brand/10 text-brand border border-brand/20 animate-pulse">
                    <Sparkles size={16} />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-white uppercase tracking-wider">
                      Discovery Project Wizard
                    </h3>
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-0.5">
                      Phase {wizardStep} of 3: {
                        wizardStep === 1 ? 'Configure Target Parameters' :
                        wizardStep === 2 ? 'AI Guided Auto-Discovery suggestion matrix' : 'Select Predictive Engine Mode'
                      }
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setIsWizardOpen(false);
                    resetWizard();
                  }}
                  className="p-1 text-slate-500 hover:text-white transition-colors cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Wizard Content (Scrollable if necessary) */}
              <div className="flex-1 overflow-y-auto p-8 scrollbar-thin">
                
                {/* PHASE 1: Scientific Parameters configure */}
                {wizardStep === 1 && (
                  <div className="space-y-6 animate-fade-in-up">
                    <div className="bg-brand/5 border border-brand/20 p-4 rounded-xl flex items-start gap-3">
                      <div className="p-2 bg-brand/10 text-brand rounded-lg border border-brand/20">
                        <Sliders size={15} />
                      </div>
                      <p className="text-xs text-slate-350 leading-relaxed font-semibold">
                        Define basic descriptors. The AI search adapter scans SQLite abstracts and Neo4j Reactome models based on these inputs to seed suggestions.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="section-label">Research Project Name</label>
                        <input
                          type="text"
                          placeholder="e.g. Metformin repurposing in CRC"
                          value={projName}
                          onChange={e => setProjName(e.target.value)}
                          className="clean-input text-xs font-semibold h-11"
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <label className="section-label">Core Target Indication (Disease)</label>
                        <input
                          type="text"
                          placeholder="e.g. Colorectal Cancer"
                          value={projDisease}
                          onChange={e => setProjDisease(e.target.value)}
                          className="clean-input text-xs font-semibold h-11"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="section-label">Target Modulator (Drug/Compound)</label>
                        <input
                          type="text"
                          placeholder="e.g. Metformin"
                          value={projDrug}
                          onChange={e => setProjDrug(e.target.value)}
                          className="clean-input text-xs font-semibold h-11"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="section-label">Target Receptor / Protein</label>
                        <input
                          type="text"
                          placeholder="e.g. PRKAA1, AMPK"
                          value={projTarget}
                          onChange={e => setProjTarget(e.target.value)}
                          className="clean-input text-xs font-semibold h-11"
                        />
                      </div>

                      <div className="space-y-2 md:col-span-2">
                        <label className="section-label">Target Signaling Pathway</label>
                        <input
                          type="text"
                          placeholder="e.g. AMPK signaling pathway"
                          value={projPathway}
                          onChange={e => setProjPathway(e.target.value)}
                          className="clean-input text-xs font-semibold h-11"
                        />
                      </div>

                      <div className="space-y-2 md:col-span-2">
                        <label className="section-label">Research Goal / Description Statement</label>
                        <textarea
                          rows={2}
                          placeholder="Determine whether therapeutic drug modulates signaling cascade targets to suppress cancer phenotype..."
                          value={projGoal}
                          onChange={e => setProjGoal(e.target.value)}
                          className="clean-input text-xs font-semibold py-3.5 resize-none"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* PHASE 2: AI Auto-Discovery real-time suggestions */}
                {wizardStep === 2 && (
                  <div className="space-y-6 animate-fade-in-up">
                    {suggestionsLoading ? (
                      <div className="flex flex-col items-center justify-center py-20 text-slate-500 text-xs">
                        <RefreshCw className="animate-spin text-brand mb-4" size={32} />
                        Scans PubMed literature abstracts and indexes to synthesize centroids suggestions...
                      </div>
                    ) : (
                      <div className="space-y-6">
                        <div className="bg-brand/5 border border-brand/20 p-4 rounded-xl flex items-start gap-3 select-text">
                          <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg border border-indigo-500/20 shrink-0">
                            <Info size={15} />
                          </div>
                          <div>
                            <span className="text-xs font-black text-brand uppercase tracking-wider block">Auto-Discovery suggestion matrix</span>
                            <p className="text-xs text-slate-350 leading-relaxed font-semibold mt-1">
                              Based on compound parameters <strong className="text-white">"{projDrug || projDisease}"</strong>, the AI resolved vector overlaps. Check matching items to automatically seed your new project's saved entities checklist.
                            </p>
                          </div>
                        </div>

                        {/* Suggested Targets */}
                        <div className="space-y-3">
                          <h4 className="text-[10px] font-black text-slate-450 uppercase tracking-widest">Suggested Target Proteins</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                            {suggestedProteins.slice(0, 8).map((p) => {
                              const isChecked = !!selectedProteins[p.entity_id];
                              return (
                                <div
                                  key={p.entity_id}
                                  onClick={() => setSelectedProteins(prev => ({ ...prev, [p.entity_id]: !prev[p.entity_id] }))}
                                  className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                                    isChecked ? 'bg-indigo-500/10 border-indigo-500/30' : 'bg-white/1 border-white/5 hover:bg-slate-900/40'
                                  }`}
                                >
                                  <div>
                                    <span className="text-xs font-black text-white uppercase block">{p.metadata?.canonical_name || p.entity_id}</span>
                                    <span className="text-[9px] text-slate-500 font-extrabold uppercase block mt-1">CONFIDENCE: {Math.round(p.composite_score * 100)}%</span>
                                  </div>
                                  <div className={`w-5 h-5 rounded border flex items-center justify-center ${isChecked ? 'border-indigo-400 bg-indigo-500/10 text-indigo-400' : 'border-white/10 text-transparent'}`}>
                                    <Check size={12} />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Suggested Pathways */}
                        <div className="space-y-3">
                          <h4 className="text-[10px] font-black text-slate-450 uppercase tracking-widest">Suggested Signaling Pathways</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                            {suggestedPathways.slice(0, 8).map((p) => {
                              const isChecked = !!selectedPathways[p.entity_id];
                              return (
                                <div
                                  key={p.entity_id}
                                  onClick={() => setSelectedPathways(prev => ({ ...prev, [p.entity_id]: !prev[p.entity_id] }))}
                                  className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                                    isChecked ? 'bg-amber-500/10 border-amber-500/30' : 'bg-white/1 border-white/5 hover:bg-slate-900/40'
                                  }`}
                                >
                                  <div>
                                    <span className="text-xs font-black text-white uppercase block">{p.metadata?.canonical_name || p.entity_id}</span>
                                    <span className="text-[9px] text-slate-500 font-extrabold uppercase block mt-1">CONFIDENCE: {Math.round(p.composite_score * 100)}%</span>
                                  </div>
                                  <div className={`w-5 h-5 rounded border flex items-center justify-center ${isChecked ? 'border-amber-400 bg-amber-500/10 text-amber-400' : 'border-white/10 text-transparent'}`}>
                                    <Check size={12} />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Hidden overlaps abstract co-occurrences */}
                        {hiddenOverlaps.length > 0 && (
                          <div className="space-y-3 select-text">
                            <h4 className="text-[10px] font-black text-slate-450 uppercase tracking-widest">Literature Centroid Overlaps</h4>
                            <div className="p-4 rounded-xl bg-slate-950/80 border border-white/5 space-y-2">
                              {hiddenOverlaps.slice(0, 2).map((item: any, idx: number) => (
                                <div key={idx} className="text-xs leading-relaxed text-slate-350 border-b border-white/5 last:border-0 pb-2 last:pb-0">
                                  • <strong className="text-white uppercase">{item.entity_name}</strong> - relevance index: <span className="text-brand font-black">{Math.round(item.relevance_score * 100)}%</span>. Reason: "{item.rationale}"
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* PHASE 3: Select Research Mode */}
                {wizardStep === 3 && (
                  <div className="space-y-6 animate-fade-in-up">
                    <div className="bg-brand/5 border border-brand/20 p-4 rounded-xl flex items-start gap-3">
                      <div className="p-2 bg-brand/10 text-brand rounded-lg border border-brand/20">
                        <Award size={15} />
                      </div>
                      <p className="text-xs text-slate-350 leading-relaxed font-semibold">
                        Choose your primary investigative pipeline profile mode. This will pre-configure active stages parameters.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[
                        { id: 'balanced', label: 'Multi-Modal Discovery Suite', desc: 'Balanced distrib weight profiles covering target similarities, abstract overlaps, transcriptomic reversals, and graph models.', color: 'border-brand/20 text-brand bg-brand/5 hover:border-brand/40' },
                        { id: 'repurposing', label: 'Drug Repurposing Engine', desc: 'Prioritizes physical protein-protein integrations networks, proximity scoring matrices, and direct bindings affinity maps.', color: 'border-amber-500/20 text-amber-400 bg-amber-500/5 hover:border-amber-500/40' },
                        { id: 'literature', label: 'Literature Mining Suite', desc: 'Highly biases semantic co-occurrence, hidden relationships calculations, and vector centroid overlays in literature abstracts.', color: 'border-cyan-500/20 text-cyan-400 bg-cyan-500/5 hover:border-cyan-500/40' },
                        { id: 'transcriptomics', label: 'Transcriptomics Reversal Lab', desc: 'Highlights tissue-aware GSEA consensus signature perturbations, GEO profiles alignments, and LINCS predictions.', color: 'border-emerald-500/20 text-emerald-400 bg-emerald-500/5 hover:border-emerald-500/40' }
                      ].map((mode) => (
                        <div
                          key={mode.id}
                          onClick={() => setResearchMode(mode.id as any)}
                          className={`p-5 rounded-2xl border transition-all cursor-pointer select-none text-left relative ${
                            researchMode === mode.id 
                              ? mode.color + ' shadow shadow-brand/10' 
                              : 'bg-white/1 border-white/5 hover:bg-slate-900/40 text-slate-400'
                          }`}
                        >
                          <div className="flex justify-between items-center mb-2.5">
                            <span className="text-xs font-black uppercase tracking-wider">{mode.label}</span>
                            {researchMode === mode.id && <CheckCircle2 size={16} />}
                          </div>
                          <p className="text-[11.5px] leading-relaxed font-semibold">
                            {mode.desc}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </div>

              {/* Wizard Footer (Actions) */}
              <div className="px-8 py-5 border-t border-white/5 bg-[#0f1720]/40 flex items-center justify-between shrink-0 select-none">
                <button
                  onClick={() => {
                    if (wizardStep === 1) {
                      setIsWizardOpen(false);
                      resetWizard();
                    } else {
                      setWizardStep(prev => (prev - 1) as any);
                    }
                  }}
                  disabled={creatingProject}
                  className="flex items-center gap-1.5 px-4.5 py-3 rounded-xl border border-white/5 bg-white/2 hover:bg-white/5 text-xs font-black uppercase tracking-wider text-slate-400 hover:text-white transition-all cursor-pointer"
                >
                  <ArrowLeft size={13} /> {wizardStep === 1 ? 'Cancel' : 'Back'}
                </button>

                <button
                  onClick={() => {
                    if (wizardStep === 1) {
                      handleProceedToStep2();
                    } else if (wizardStep === 2) {
                      setWizardStep(3);
                    } else {
                      handleLaunchProject();
                    }
                  }}
                  disabled={creatingProject || (wizardStep === 2 && suggestionsLoading)}
                  className="flex items-center gap-1.5 px-5 py-3 rounded-xl bg-brand hover:bg-brand/90 text-white text-xs font-black uppercase tracking-widest transition-all cursor-pointer shadow-lg shadow-brand/10 hover:shadow-brand/20 disabled:opacity-50"
                >
                  {creatingProject ? (
                    <>
                      <RefreshCw size={13} className="animate-spin" />
                      Registering Workspace...
                    </>
                  ) : wizardStep === 3 ? (
                    <>
                      <Sparkles size={13} />
                      Launch Pipeline
                    </>
                  ) : (
                    <>
                      Next <ChevronRight size={13} />
                    </>
                  )}
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

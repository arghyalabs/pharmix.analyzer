import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Activity, Compass, Layers, Search, Network, Share2, CheckCircle, FileText, 
  ChevronRight, ChevronLeft, HelpCircle, Database, BookOpen, AlertTriangle, 
  Trash2, Plus, Edit3, Award, Sparkles, Send, Notebook, Tag, Info
} from 'lucide-react';
import { 
  getFolder, 
  updateProjectStage, 
  getSavedEntities, 
  saveEntity, 
  deleteSavedEntity, 
  getAnnotations, 
  addAnnotation, 
  deleteAnnotation,
  WorkspaceFolder,
  SavedEntity,
  WorkspaceAnnotation
} from '../services/workspaceService';

// Import Stage Pages
import AnalyzerPage from './AnalyzerPage';
import RepurposePage from './RepurposePage';
import TranscriptomicsPage from './TranscriptomicsPage';
import SemanticSearchPage from './SemanticSearchPage';
import GraphPage from './GraphPage';
import HypothesisPage from './HypothesisPage';
import ExportsPage from './ExportsPage';

// Beautiful scientific timeline details
const PIPELINE_STAGES = [
  { index: 0, label: "Stage A: Drug/Disease Map", desc: "Resolve molecular targets, indications, and direct mechanisms of action.", color: "text-indigo-400" },
  { index: 1, label: "Stage B: Target & Pathway Explorer", desc: "Compare binding similarity matrices and trace active signaling pathways.", color: "text-amber-400" },
  { index: 2, label: "Stage C: Transcriptomic Reversal Lab", desc: "Query GEO signatures and plot LINCS cellular perturbation reversals.", color: "text-emerald-400" },
  { index: 3, label: "Stage D: Semantic Literature Mining", desc: "Discover hidden publications overlays and cross-reference clinical centroids.", color: "text-cyan-400" },
  { index: 4, label: "Stage E: Graph Biology & Subgraphs", desc: "Assemble saved project elements into an interactive D3 force network.", color: "text-blue-400" },
  { index: 5, label: "Stage F: Mechanistic Hypothesis Generator", desc: "Compile publication-grade, explainable Systems Biology reasoning reports.", color: "text-purple-400" },
  { index: 6, label: "Stage G: Experimental Validation Assays", desc: "Expose concrete in vitro / in vivo validation assay recommendations.", color: "text-rose-400" },
  { index: 7, label: "Stage H: Publication Dossier Export", desc: "Export formatted BibTeX bibliographies and print regulatory PDF dossiers.", color: "text-brand" }
];

export default function ProjectWorkspacePage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const projectId = Number(id);
  const activeStage = parseInt(searchParams.get("stage") || "0", 10);

  // Project data states
  const [project, setProject] = useState<WorkspaceFolder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Workspace sub-data states
  const [savedEntities, setSavedEntities] = useState<SavedEntity[]>([]);
  const [annotations, setAnnotations] = useState<WorkspaceAnnotation[]>([]);
  const [newAnnotation, setNewAnnotation] = useState('');
  const [newEntityName, setNewEntityName] = useState('');
  const [newEntityType, setNewEntityType] = useState<'drug' | 'pathway' | 'disease' | 'signature' | 'literature'>('drug');
  const [newEntityId, setNewEntityId] = useState('');

  // UI state
  const [showNotebook, setShowNotebook] = useState(true);

  // Fetch project details, saved entities, and annotations on mount
  useEffect(() => {
    if (!projectId) return;
    
    async function loadWorkspaceData() {
      setLoading(true);
      setError(null);
      try {
        const projData = await getFolder(projectId);
        setProject(projData);

        // Sync stage from database if not set in URL
        if (!searchParams.get("stage") && projData.active_stage !== undefined) {
          setSearchParams({ stage: String(projData.active_stage) });
        }

        const [entitiesData, annotationsData] = await Promise.all([
          getSavedEntities(projectId),
          getAnnotations(projectId)
        ]);
        setSavedEntities(entitiesData);
        setAnnotations(annotationsData);
      } catch (err) {
        console.error("Error loading project workspace details:", err);
        setError(err instanceof Error ? err.message : "Failed to load project workspace. Verify backend services are active.");
      } finally {
        setLoading(false);
      }
    }
    
    loadWorkspaceData();
  }, [projectId]);

  // Sync stage to backend database when URL changes
  useEffect(() => {
    if (!projectId || activeStage < 0 || activeStage > 7) return;
    updateProjectStage(projectId, activeStage).catch(err => {
      console.error("Failed to sync stage progress with database:", err);
    });
  }, [projectId, activeStage]);

  // Handler: Add custom entity manually
  const handleSaveEntityManually = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEntityName.trim() || !newEntityId.trim()) return;
    try {
      const saved = await saveEntity(
        projectId,
        newEntityType,
        newEntityId.trim(),
        newEntityName.trim(),
        { added_by: "Project Coordinator Wizard" }
      );
      setSavedEntities(prev => [...prev, saved]);
      setNewEntityName('');
      setNewEntityId('');
    } catch (err) {
      console.error("Failed to persist custom entity node:", err);
    }
  };

  // Handler: Delete entity
  const handleDeleteEntity = async (entityRecordId: number) => {
    try {
      await deleteSavedEntity(projectId, entityRecordId);
      setSavedEntities(prev => prev.filter(e => e.id !== entityRecordId));
    } catch (err) {
      console.error("Failed to delete saved entity node:", err);
    }
  };

  // Handler: Add researcher note/annotation
  const handleAddAnnotationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAnnotation.trim()) return;
    try {
      const added = await addAnnotation(
        projectId,
        "project_stage",
        String(activeStage),
        newAnnotation.trim(),
        "Lead Investigator"
      );
      setAnnotations(prev => [added, ...prev]);
      setNewAnnotation('');
    } catch (err) {
      console.error("Failed to persist annotation note:", err);
    }
  };

  // Handler: Delete annotation
  const handleDeleteAnnotation = async (annoId: number) => {
    try {
      await deleteAnnotation(projectId, annoId);
      setAnnotations(prev => prev.filter(a => a.id !== annoId));
    } catch (err) {
      console.error("Failed to delete annotation note:", err);
    }
  };

  // Stepper: Switch step
  const handleSwitchStep = (nextIndex: number) => {
    if (nextIndex >= 0 && nextIndex <= 7) {
      setSearchParams({ stage: String(nextIndex) });
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-[#07090c] text-slate-400">
        <div className="relative flex flex-col items-center gap-4">
          <div className="h-12 w-12 rounded-full border-t-2 border-indigo-500 animate-spin" />
          <div className="text-xs tracking-widest uppercase font-mono text-indigo-400 animate-pulse">
            Assembling Unified Research Pipeline...
          </div>
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="flex flex-col h-screen w-full items-center justify-center bg-[#07090c] p-8 text-center">
        <div className="p-4 bg-red-500/10 rounded-full mb-4 border border-red-500/25">
          <AlertTriangle className="text-red-400" size={32} />
        </div>
        <h3 className="text-base font-black text-white uppercase tracking-wider">
          Workspace Synchronization Error
        </h3>
        <p className="text-sm text-slate-500 font-bold uppercase tracking-wider max-w-md mt-2 leading-relaxed">
          {error || "Could not retrieve project workspace parameters."}
        </p>
        <button
          onClick={() => navigate('/dashboard')}
          className="mt-6 px-6 py-3 rounded-xl bg-brand hover:bg-brand/90 text-white text-xs font-black uppercase tracking-widest cursor-pointer transition-all"
        >
          Exit to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full bg-[#07090c] overflow-hidden select-none relative">
      {/* ── Left Dynamic Component Viewport (Fills screen or shares with notebook) ── */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        {/* Dynamic Project Ribbon Header */}
        <header className="px-8 py-5 border-b border-white/5 bg-[#0f1720]/45 flex flex-wrap items-center justify-between gap-4 z-10 flex-shrink-0">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2.5 py-0.5 rounded bg-brand/15 border border-brand/25 text-brand text-[10px] font-black uppercase tracking-wider">
                {project.research_mode || "Multi-Modal"}
              </span>
              <span className="px-2.5 py-0.5 rounded bg-slate-800 border border-white/5 text-slate-400 text-[10px] font-black uppercase tracking-wider">
                ACTIVE STAGE: {String.fromCharCode(65 + activeStage)}
              </span>
            </div>
            <h1 className="text-lg font-black text-white uppercase tracking-tight leading-none flex items-center gap-2">
              <Sparkles size={18} className="text-brand animate-pulse" />
              {project.name}
            </h1>
            <p className="text-xs text-slate-500 font-extrabold uppercase mt-1 leading-normal max-w-2xl truncate">
              GOAL: {project.research_goal || "Explainable biomedical therapeutic modeling"}
            </p>
          </div>

          <div className="flex items-center gap-4">
            {/* Quick parameter badges */}
            <div className="hidden xl:flex items-center gap-2.5 text-xs font-black uppercase select-text">
              {project.drug && (
                <div className="px-3.5 py-1.5 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/15">
                  DRUG: {project.drug}
                </div>
              )}
              {project.disease && (
                <div className="px-3.5 py-1.5 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/15">
                  DISEASE: {project.disease}
                </div>
              )}
              {project.target_protein && (
                <div className="px-3.5 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/15">
                  TARGET: {project.target_protein}
                </div>
              )}
            </div>

            <button
              onClick={() => setShowNotebook(prev => !prev)}
              className={`px-4.5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider border cursor-pointer transition-all flex items-center gap-2 ${
                showNotebook 
                  ? 'bg-brand/10 text-brand border-brand/35 shadow shadow-brand/10' 
                  : 'bg-transparent border-white/5 text-slate-400 hover:text-slate-200'
              }`}
              title="Toggle Project Notebook & Saved Nodes"
            >
              <Notebook size={14} />
              Notebook
            </button>
          </div>
        </header>

        {/* Stepper Navigation ribbon */}
        <div className="px-8 py-3.5 border-b border-white/5 bg-[#0b0d10] flex items-center justify-between gap-6 z-10 flex-shrink-0">
          <button
            onClick={() => handleSwitchStep(activeStage - 1)}
            disabled={activeStage === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-white/2 hover:bg-white/5 border border-white/5 text-slate-400 hover:text-white transition-all disabled:opacity-20 text-xs font-black uppercase tracking-wider cursor-pointer"
          >
            <ChevronLeft size={14} /> Back
          </button>

          {/* Stepper Timeline Tracker */}
          <div className="hidden lg:flex items-center gap-2 overflow-x-auto py-1 scrollbar-none flex-1 justify-center max-w-3xl">
            {PIPELINE_STAGES.map((s, idx) => {
              const isPast = idx < activeStage;
              const isCurrent = idx === activeStage;
              return (
                <React.Fragment key={idx}>
                  <button
                    onClick={() => handleSwitchStep(idx)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                      isCurrent 
                        ? 'bg-brand text-white border-brand shadow shadow-brand/10' 
                        : isPast 
                          ? 'bg-slate-900/60 border-brand/20 text-slate-300' 
                          : 'bg-transparent border-white/5 text-slate-500 hover:text-slate-350'
                    }`}
                    title={s.desc}
                  >
                    {String.fromCharCode(65 + idx)}
                  </button>
                  {idx < 7 && <div className={`w-3.5 h-[1.5px] ${isPast ? 'bg-brand/50' : 'bg-white/5'}`} />}
                </React.Fragment>
              );
            })}
          </div>

          <div className="flex-1 lg:hidden text-center text-xs font-extrabold uppercase text-slate-400 tracking-wider">
            {PIPELINE_STAGES[activeStage].label}
          </div>

          <button
            onClick={() => handleSwitchStep(activeStage + 1)}
            disabled={activeStage === 7}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-brand text-white border border-brand/20 shadow hover:shadow-brand/25 transition-all disabled:opacity-20 text-xs font-black uppercase tracking-wider cursor-pointer"
          >
            Continue <ChevronRight size={14} />
          </button>
        </div>

        {/* Core Stage Content Box */}
        <div className="flex-1 overflow-y-auto relative scrollbar-thin">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeStage}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.22 }}
              className="w-full h-full relative"
            >
              {activeStage === 0 && (
                <AnalyzerPage predefinedDrug={project.drug} predefinedDisease={project.disease} />
              )}
              {activeStage === 1 && (
                <RepurposePage predefinedDrug={project.drug} predefinedDisease={project.disease} />
              )}
              {activeStage === 2 && (
                <TranscriptomicsPage predefinedDrug={project.drug} predefinedDisease={project.disease} />
              )}
              {activeStage === 3 && (
                <SemanticSearchPage predefinedDrug={project.drug} predefinedDisease={project.disease} />
              )}
              {activeStage === 4 && (
                <GraphPage predefinedDrug={project.drug} predefinedDisease={project.disease} />
              )}
              {activeStage === 5 && (
                <HypothesisPage 
                  predefinedDrug={project.drug} 
                  predefinedDisease={project.disease} 
                  predefinedPathway={project.pathway} 
                  predefinedTarget={project.target_protein} 
                />
              )}
              {activeStage === 6 && (
                <ValidationRecommendationsPanel project={project} />
              )}
              {activeStage === 7 && (
                <ExportsPage predefinedFolderId={project.id} />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* ── Right Notebook Panel Drawer (Collapsable, 320px) ── */}
      <AnimatePresence>
        {showNotebook && (
          <motion.aside
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 340, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="border-l border-white/5 bg-[#0f1720]/85 backdrop-blur-md flex flex-col h-full flex-shrink-0 z-10 relative overflow-hidden"
          >
            <div className="p-6 border-b border-white/5 flex items-center justify-between select-none">
              <span className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                <Notebook size={14} className="text-brand animate-pulse" />
                Project Notebook
              </span>
              <button 
                onClick={() => setShowNotebook(false)}
                className="text-[10px] font-black text-slate-500 hover:text-white uppercase tracking-widest cursor-pointer transition-colors"
              >
                Hide
              </button>
            </div>

            {/* Notebook Content Scroll */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin">
              
              {/* Active Stage Timeline Info */}
              <div className="bg-brand/5 border border-brand/20 p-4 rounded-xl space-y-2 select-text">
                <span className={`text-[10px] font-black uppercase tracking-wider ${PIPELINE_STAGES[activeStage].color}`}>
                  {PIPELINE_STAGES[activeStage].label}
                </span>
                <p className="text-xs text-slate-350 leading-relaxed font-semibold">
                  {PIPELINE_STAGES[activeStage].desc}
                </p>
              </div>

              {/* Saved project elements list */}
              <div className="space-y-3.5">
                <div className="flex justify-between items-center select-none">
                  <h4 className="text-[10.5px] font-black text-slate-400 uppercase tracking-wider">
                    Saved Nodes & Crossovers
                  </h4>
                  <span className="text-[9px] bg-white/5 border border-white/5 px-2 py-0.5 rounded text-slate-500 font-extrabold uppercase select-none">
                    {savedEntities.length} Total
                  </span>
                </div>

                {/* Saved Entities lists */}
                <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1 scrollbar-thin">
                  {savedEntities.map(entity => (
                    <div 
                      key={entity.id} 
                      className="p-3 bg-white/2 border border-white/5 rounded-xl flex items-start justify-between gap-3 group select-text hover:bg-slate-900/40 transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className={`text-[8.5px] font-extrabold px-1.5 py-0.2 rounded border ${
                            entity.entity_type === 'drug' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' :
                            entity.entity_type === 'target' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                            entity.entity_type === 'pathway' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                            'bg-rose-500/10 text-rose-400 border-rose-500/20'
                          }`}>
                            {entity.entity_type.toUpperCase()}
                          </span>
                        </div>
                        <h5 className="text-[11.5px] font-black text-slate-200 mt-1 truncate uppercase">
                          {entity.name}
                        </h5>
                        <p className="text-[9px] text-slate-500 font-extrabold uppercase mt-0.5 tracking-wide">
                          ID: {entity.entity_id}
                        </p>
                      </div>
                      <button
                        onClick={() => handleDeleteEntity(entity.id)}
                        className="text-slate-500 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-all cursor-pointer p-1"
                        title="Delete node from project"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}

                  {savedEntities.length === 0 && (
                    <p className="text-[11.5px] text-slate-650 italic text-center py-4 font-semibold">
                      No molecular nodes saved in this research workspace.
                    </p>
                  )}
                </div>

                {/* Form to add entity manually */}
                <form onSubmit={handleSaveEntityManually} className="space-y-2 border-t border-white/5 pt-3.5">
                  <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest block">
                    Register Custom Node Node
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Entity Name (e.g. mTOR)"
                      value={newEntityName}
                      onChange={e => setNewEntityName(e.target.value)}
                      className="clean-input text-[11px] px-2.5 py-1.5 h-8 border-slate-800"
                    />
                    <input
                      type="text"
                      placeholder="Node ID (e.g. hsa04150)"
                      value={newEntityId}
                      onChange={e => setNewEntityId(e.target.value)}
                      className="clean-input text-[11px] px-2.5 py-1.5 h-8 border-slate-800"
                    />
                  </div>
                  <div className="flex gap-2">
                    <select
                      value={newEntityType}
                      onChange={e => setNewEntityType(e.target.value as any)}
                      className="flex-1 bg-[#0b0d10] border border-slate-800 rounded-lg text-[10px] text-slate-350 outline-none px-2 h-8 cursor-pointer font-bold"
                    >
                      <option value="drug">Drug</option>
                      <option value="pathway">Pathway</option>
                      <option value="disease">Disease</option>
                      <option value="literature">Literature</option>
                    </select>
                    <button
                      type="submit"
                      className="px-3 rounded-lg bg-brand hover:bg-brand/90 text-white text-[10px] font-black uppercase tracking-wider cursor-pointer flex items-center justify-center gap-1 h-8"
                    >
                      <Plus size={10} /> Add
                    </button>
                  </div>
                </form>
              </div>

              {/* Research annotations & Stage Diary */}
              <div className="space-y-3.5 border-t border-white/5 pt-6">
                <div className="flex justify-between items-center select-none">
                  <h4 className="text-[10.5px] font-black text-slate-400 uppercase tracking-wider">
                    Investigator Diary
                  </h4>
                  <span className="text-[9px] bg-white/5 border border-white/5 px-2 py-0.5 rounded text-slate-500 font-extrabold uppercase">
                    {annotations.length} Notes
                  </span>
                </div>

                {/* Form to submit annotation */}
                <form onSubmit={handleAddAnnotationSubmit} className="relative">
                  <input
                    type="text"
                    placeholder="Type analytical note for this stage..."
                    value={newAnnotation}
                    onChange={e => setNewAnnotation(e.target.value)}
                    className="clean-input text-[11px] pr-9 py-2.5 h-9 border-slate-800 text-slate-300"
                  />
                  <button
                    type="submit"
                    className="absolute right-2 top-1.5 text-slate-500 hover:text-brand cursor-pointer"
                  >
                    <Send size={12} />
                  </button>
                </form>

                {/* Annotations listings */}
                <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1 scrollbar-thin select-text">
                  {annotations.map(anno => (
                    <div 
                      key={anno.id} 
                      className="p-3 bg-white/2 border border-white/5 rounded-xl space-y-1.5 relative group hover:bg-slate-900/40 transition-colors"
                    >
                      <button
                        onClick={() => handleDeleteAnnotation(anno.id)}
                        className="absolute top-2.5 right-2.5 text-slate-600 hover:text-rose-450 opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                        title="Delete note"
                      >
                        <Trash2 size={11} />
                      </button>
                      <div className="flex justify-between items-center text-[9px] text-slate-500 font-extrabold uppercase tracking-wide">
                        <span>STAGE {String.fromCharCode(65 + parseInt(anno.target_id, 10))} • {anno.author}</span>
                      </div>
                      <p className="text-[11.5px] text-slate-300 font-semibold leading-relaxed">
                        {anno.text}
                      </p>
                    </div>
                  ))}

                  {annotations.length === 0 && (
                    <p className="text-[11.5px] text-slate-650 italic text-center py-4 font-semibold select-none">
                      No annotations diary entry recorded.
                    </p>
                  )}
                </div>
              </div>

            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}

// Gorgeous High-Fidelity Validation recommendations sub-panel (Stage G)
function ValidationRecommendationsPanel({ project }: { project: WorkspaceFolder }) {
  const target = project.target_protein || "KIT Proto-oncogene";
  const pathway = project.pathway || "PI3K-Akt signaling pathway";
  const drug = project.drug || "Imatinib";

  // Beautiful validation recommendations protocols
  const protocols = [
    {
      id: "qpcr",
      category: "In Vitro Validation",
      title: "qPCR Transcript Regulation Assays",
      objective: `Resolve transcriptional perturbation of downstream target biomarkers regulated by ${pathway}.`,
      method: "Design RT-qPCR primers matching disease Centroids. Cell lines should be treated with vehicle vs compound gradients (0.1, 1, 10 μM) for 24h.",
      markers: "GAPDH reference, target gene vectors transcript suppression rates.",
      glow: "border-indigo-500/20 text-indigo-400 bg-indigo-500/5"
    },
    {
      id: "western",
      category: "In Vitro Validation",
      title: "Western Blot Phosphorylation Cascades Check",
      objective: `Confirm target binding and kinase inhibition velocity on ${target}.`,
      method: `Run cell lysates on SDS-PAGE. Immunoblot with antibodies targeting phosphorylated residues of ${target} (e.g. p-AKT S473 or corresponding targets) to verify dose-dependent phosphorylation decay.`,
      markers: `Anti-phospho-${target}, anti-total ${target}, Tubulin loading baseline.`,
      glow: "border-emerald-500/20 text-emerald-400 bg-emerald-500/5"
    },
    {
      id: "crispr",
      category: "In Vitro Validation",
      title: "CRISPR Knockout Functional Synergy",
      objective: `Validate drug pathway sensitivity upon CRISPR-mediated knockout of ${target}.`,
      method: `Deliver Cas9-sgRNA complexes targeting ${target} into cell niches. Compare cell viability decay curves of wild-type versus CRISPR-knockout cells under ${drug} treatments to prove therapeutic target reliance.`,
      markers: "sgRNA target deletion PCR sequences confirmation, Synergistic IC50 shift index.",
      glow: "border-purple-500/20 text-purple-400 bg-purple-500/5"
    },
    {
      id: "xenograft",
      category: "In Vivo Validation",
      title: "Pre-Clinical Cell Xenograft Model",
      objective: `Confirm pre-clinical in vivo efficacy of ${drug} in tissue-specific tumor environments.`,
      method: "Inject target cells subcutaneously into immunocompromised mice models. Treat cohort groups daily with corresponding formulated compound dosages. Track tumor volume growth rates over 28-day periods.",
      markers: "Tumor size measurement metrics, body-weight telemetry, Ki-67 immunohistochemistry markers.",
      glow: "border-rose-500/20 text-rose-400 bg-rose-500/5"
    }
  ];

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8 select-text font-sans pb-16">
      <div>
        <span className="px-2.5 py-0.5 rounded bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[10px] font-black tracking-widest uppercase">
          Stage G Assay Panel
        </span>
        <h2 className="page-title mt-2">
          Validation Assay Recommendations
        </h2>
        <p className="text-sm text-slate-400 mt-2 max-w-2xl leading-relaxed font-semibold">
          High-fidelity publication-ready experimental validation protocols designed to verify the explainable AI systems biology hypothesis generated in previous stages.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {protocols.map(p => (
          <div 
            key={p.id} 
            className={`border rounded-2xl p-6.5 space-y-4 shadow-xl select-text transition-all duration-300 hover:-translate-y-0.5 ${p.glow}`}
          >
            <div>
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block">
                {p.category}
              </span>
              <h3 className="text-base font-black text-white uppercase mt-1">
                {p.title}
              </h3>
            </div>
            
            <div className="space-y-3.5 text-xs md:text-sm font-semibold leading-relaxed text-slate-350">
              <div>
                <span className="text-[11px] text-slate-500 uppercase font-bold tracking-wider block mb-1">Assay Objective</span>
                <p>{p.objective}</p>
              </div>
              <div className="h-[1px] bg-white/5" />
              <div>
                <span className="text-[11px] text-slate-500 uppercase font-bold tracking-wider block mb-1">Recommended Method</span>
                <p className="leading-relaxed">{p.method}</p>
              </div>
              <div className="h-[1px] bg-white/5" />
              <div>
                <span className="text-[11px] text-slate-500 uppercase font-bold tracking-wider block mb-1">Validation Biomarkers</span>
                <p className="font-mono text-xs">{p.markers}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Assay sign-off call-to-action */}
      <div className="bg-[#0b0d10] border border-white/5 p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xl">
        <div className="flex items-start gap-3">
          <div className="p-3 bg-rose-500/10 text-rose-400 border border-rose-500/25 rounded-xl shrink-0">
            <Info size={18} />
          </div>
          <div>
            <h4 className="text-sm font-black text-white uppercase">Experimental Integrity Protocol</h4>
            <p className="text-xs text-slate-450 mt-1 max-w-xl leading-relaxed font-semibold">
              These validation protocols align directly with the molecular bindings cascade. Proceed to Stage H to compile references bibliography, download RIS/EndNote citation catalogs, and export a complete Nature-reviews curation portfolio dossier.
            </p>
          </div>
        </div>
        
        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest text-right shrink-0 select-none">
          Integrity Standard compliant
        </span>
      </div>
    </div>
  );
}

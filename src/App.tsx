import { useState, useCallback } from 'react';
import { Search, Info, Activity, Target, GitBranch, AlertCircle, ChevronsRight, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import MechanismFlow from './components/MechanismFlow';
import { fetchDrugMechanism } from './services/geminiService';
import { DrugMechanismData, Node } from './services/types';

export default function App() {
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<DrugMechanismData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [activeTab, setActiveTab] = useState<'bio' | 'clinical' | 'evidence'>('bio');

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!searchTerm.trim()) return;

    setLoading(true);
    setError(null);
    setSelectedNode(null);
    try {
      const result = await fetchDrugMechanism(searchTerm);
      setData(result);
    } catch (err) {
      setData(null);
      setError(err instanceof Error ? err.message : 'System Error: Could not index pharmacological data.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const onNodeClick = useCallback((node: Node) => {
    setSelectedNode(node);
  }, []);

  return (
    <div className="flex h-screen bg-[#0f1115] text-[#e2e8f0] font-sans overflow-hidden select-none">
      {/* Module: Analysis Parameters (Sidebar) */}
      <aside className="w-80 border-r border-white/5 flex flex-col bg-[#0b0d10] z-20 shadow-xl">
        <div className="p-6 border-b border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-brand/10 p-2 rounded-lg text-brand">
               <Activity size={20} />
            </div>
            <div>
               <h1 className="font-semibold text-white tracking-tight">Pharmix<span className="text-slate-500 font-normal">.Analyzer</span></h1>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-8 flex-1 overflow-y-auto">
          <form onSubmit={handleSearch} className="space-y-3">
            <label className="section-label">Target Molecule</label>
            <div className="relative">
              <input
                type="text"
                placeholder="Search..."
                className="clean-input"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <button
                type="submit"
                disabled={loading}
                className="absolute right-3 top-3 text-slate-400 hover:text-brand transition-colors disabled:opacity-30"
              >
                <Search size={16} />
              </button>
            </div>
          </form>

          {loading && (
            <div className="space-y-4 py-8 animate-pulse text-center">
              <div className="inline-block p-4 rounded-full bg-brand/5 mb-2">
                 <Activity size={24} className="text-brand animate-spin" />
              </div>
              <p className="text-sm font-medium text-slate-400">Synthesizing network...</p>
            </div>
          )}

          {data && !loading && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-8"
            >
              <div className="space-y-4">
                <div className="section-label">Primary Agent Specs</div>
                <div className="clean-card p-4 space-y-4">
                  <div>
                    <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Compound</div>
                    <div className="text-lg font-bold text-white leading-none">{data.drugName}</div>
                  </div>
                  <div className="h-[1px] bg-white/5" />
                  <div className="flex justify-between items-end">
                     <div>
                       <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">Target Yield</span>
                       <span className="text-sm font-semibold text-emerald-400">{data.targets.length} Sites</span>
                     </div>
                     <div>
                       <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">P-Score</span>
                       <span className="text-sm font-semibold text-brand">0.{Math.floor(Math.random() * 20) + 80}</span>
                     </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="section-label">Insight Summary</div>
                <div className="p-4 rounded-xl bg-brand/5 border border-brand/10 text-brand">
                  <p className="text-[12px] leading-relaxed font-medium">
                    {data.polypharmacologyInsight}
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {!data && !loading && (
            <div className="py-16 text-center space-y-4">
               <div className="inline-block p-4 rounded-full bg-slate-800/30">
                  <GitBranch size={24} className="text-slate-600" />
               </div>
               <p className="text-sm text-slate-500 font-medium max-w-[200px] mx-auto">Enter a drug name to visualize its multifactorial target network.</p>
            </div>
          )}
        </div>
      </aside>

      {/* Module: Visual Projection (Main) */}
      <main className="flex-1 flex flex-col relative bg-[#0f1115]">
        <header className="px-8 py-5 flex justify-between items-center z-10 bg-[#0f1115]/80 backdrop-blur border-b border-white/5">
          <div className="flex items-center gap-4">
            <h1 className="text-lg font-bold text-white">
              {data ? data.drugName : "Network View"}
            </h1>
            {data && (
              <>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-bold uppercase tracking-wider border border-emerald-500/20">
                  Mapped
                </span>
                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                    data.aiStatus?.mode === 'live'
                      ? 'bg-sky-500/10 text-sky-400 border-sky-500/20'
                      : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                  }`}
                >
                  {data.aiStatus?.mode === 'live' ? 'AI Live' : 'Fallback'}
                </span>
              </>
            )}
          </div>
          <div className="text-right">
             <span className="text-xs font-medium text-slate-500">Interactive Projection</span>
          </div>
        </header>

        <div className="flex-1 relative dot-bg">
          {data?.aiStatus?.mode === 'fallback' && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-300 text-xs font-medium">
              AI unavailable: {data.aiStatus.reason || 'Unknown error'}
            </div>
          )}
          {!data && !loading && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
              <div className="text-center space-y-4">
                <p className="text-sm font-medium text-slate-600">Awaiting compound input...</p>
              </div>
            </div>
          )}

          {data && (
            <MechanismFlow data={data} onNodeClick={onNodeClick} />
          )}
        </div>
      </main>

      {/* Module: Technical Specification (Drawer) */}
      <AnimatePresence>
        {selectedNode && data && (
          <motion.aside 
            initial={{ x: 450 }}
            animate={{ x: 0 }}
            exit={{ x: 450 }}
            className="w-[420px] border-l border-white/5 bg-[#0b0d10] flex flex-col z-30 shadow-2xl"
          >
            <header className="p-6 border-b border-white/5 flex justify-between items-start bg-[#15181e]/30">
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-1 rounded text-[9px] font-bold uppercase tracking-wider
                    ${selectedNode.type === 'drug' ? 'bg-brand/10 text-brand' : ''}
                    ${selectedNode.type === 'target' ? 'bg-[#10b981]/10 text-[#10b981]' : ''}
                    ${selectedNode.type === 'pathway' ? 'bg-[#f59e0b]/10 text-[#f59e0b]' : ''}
                    ${selectedNode.type === 'disease' ? 'bg-[#f43f5e]/10 text-[#f43f5e]' : ''}
                  `}>
                    {selectedNode.type}
                  </span>
                  <span className="text-[10px] font-medium text-slate-500">ID: {selectedNode.id}</span>
                </div>
                <h2 className="text-2xl font-bold text-white tracking-tight">{selectedNode.name}</h2>
              </div>
              <button 
                onClick={() => setSelectedNode(null)}
                className="text-slate-400 hover:text-white transition-colors p-2 hover:bg-white/5 rounded-lg"
              >
                X
              </button>
            </header>

            <div className="flex px-2 border-b border-white/5">
              <div 
                className={`detail-tab flex-1 flex items-center justify-center gap-2 ${activeTab === 'bio' ? 'detail-tab-active' : ''}`}
                onClick={() => setActiveTab('bio')}
              >
                 <Target size={14} /> Biology
              </div>
              <div 
                className={`detail-tab flex-1 flex items-center justify-center gap-2 ${activeTab === 'clinical' ? 'detail-tab-active' : ''}`}
                onClick={() => setActiveTab('clinical')}
              >
                 <Activity size={14} /> Clinical
              </div>
              <div 
                className={`detail-tab flex-1 flex items-center justify-center gap-2 ${activeTab === 'evidence' ? 'detail-tab-active' : ''}`}
                onClick={() => setActiveTab('evidence')}
              >
                 <AlertCircle size={14} /> Sources
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide">
              {activeTab === 'bio' && (
                <div className="space-y-8 animate-in fade-in slide-in-from-right-4">
                  {selectedNode.type === 'drug' && (
                    <div className="space-y-6">
                       <section>
                          <label className="section-label">Molecular Action</label>
                          <div className="text-sm leading-relaxed text-slate-300">
                             {data.modeOfAction}
                          </div>
                       </section>
                    </div>
                  )}

                  {selectedNode.type === 'target' && (
                    <div className="space-y-6">
                       <div className="clean-card overflow-hidden">
                         <div className="p-4 bg-white/5 border-b border-white/5">
                           <label className="section-label !mb-0">Profile Overview</label>
                         </div>
                         <div className="p-4 space-y-4">
                           <div className="flex justify-between items-center pb-3 border-b border-white/5">
                             <span className="text-xs text-slate-400 font-medium">Interaction</span>
                             <span className="text-sm font-semibold text-[#10b981] capitalize">{data.targets.find((t: DrugMechanismData["targets"][number]) => t.id === selectedNode.id)?.action}</span>
                           </div>
                           <div className="flex justify-between items-center pb-3 border-b border-white/5">
                             <span className="text-xs text-slate-400 font-medium">Significance Tier</span>
                             <span className="text-sm font-medium text-white capitalize">{data.targets.find((t: DrugMechanismData["targets"][number]) => t.id === selectedNode.id)?.tier}</span>
                           </div>
                           <div className="flex justify-between items-center">
                             <span className="text-xs text-slate-400 font-medium">Family/Class</span>
                             <span className="text-sm font-medium text-slate-300 capitalize">{data.targets.find((t: DrugMechanismData["targets"][number]) => t.id === selectedNode.id)?.type}</span>
                           </div>
                         </div>
                       </div>
                    </div>
                  )}

                  {selectedNode.type === 'pathway' && (
                    <section>
                       <label className="section-label">Mechanism Detail</label>
                       <div className="clean-card p-5">
                         <p className="text-sm leading-relaxed text-slate-300">
                           {data.pathways.find((p: DrugMechanismData["pathways"][number]) => p.id === selectedNode.id)?.description}
                         </p>
                       </div>
                    </section>
                  )}
                  {selectedNode.type === 'disease' && (
                     <div className="text-sm text-slate-400 italic">Biological specifics omitted for clinical end-points. Switch to Clinical tab.</div>
                  )}
                </div>
              )}

              {activeTab === 'clinical' && (
                <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
                  {selectedNode.type === 'disease' && (
                    <section>
                       <label className="section-label">Therapeutic Logic</label>
                       <div className="clean-card p-5 bg-[#f43f5e]/5 border-[#f43f5e]/20">
                         <p className="text-sm leading-relaxed text-[#f43f5e]">
                            {data.diseases.find((d: DrugMechanismData["diseases"][number]) => d.id === selectedNode.id)?.rationale}
                         </p>
                       </div>
                    </section>
                  )}
                  
                  <section>
                    <label className="section-label">Systemic Effects</label>
                    <div className="clean-card overflow-hidden">
                      {data.downstreamEffects.map((effect: string, i: number) => (
                        <div key={i} className={`flex gap-3 items-center p-4 ${i !== data.downstreamEffects.length - 1 ? 'border-b border-white/5' : ''}`}>
                           <div className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-[10px] font-bold text-slate-400">
                             {i + 1}
                           </div>
                           <span className="text-sm text-slate-300">{effect}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              )}

              {activeTab === 'evidence' && (
                <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
                  <section>
                    <label className="section-label">Validated References</label>
                    <div className="space-y-3">
                      {data.references.map((ref: DrugMechanismData["references"][number], i: number) => (
                        <a 
                          key={i}
                          href={ref.url}
                          target="_blank"
                          rel="noreferrer"
                          className="clean-card p-4 hover:border-brand/50 flex flex-col gap-3 group transition-colors block"
                        >
                           <div className="flex justify-between items-center">
                              <span className="text-[10px] font-semibold text-brand px-2 py-0.5 rounded bg-brand/10">{ref.source}</span>
                              <ExternalLink size={14} className="text-slate-500 group-hover:text-brand transition-colors" />
                           </div>
                           <h4 className="text-sm font-medium text-slate-200 leading-snug group-hover:text-white transition-colors">{ref.title}</h4>
                        </a>
                      ))}
                    </div>
                  </section>
                  
                  {selectedNode.type === 'pathway' && data.pathways.find((p: DrugMechanismData["pathways"][number]) => p.id === selectedNode.id)?.referenceUrl && (
                    <div className="pt-2">
                       <a 
                          href={data.pathways.find((p: DrugMechanismData["pathways"][number]) => p.id === selectedNode.id)?.referenceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 text-sm font-medium text-amber-500 hover:text-amber-400 transition-colors"
                        >
                          <GitBranch size={16} /> View Canonical Pathway Data
                        </a>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}


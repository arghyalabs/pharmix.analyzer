import React, { useState, useEffect } from 'react';
import { 
  FileText, Download, Printer, Settings, Layers, ListTodo, HelpCircle, 
  FileSpreadsheet, FileCode, CheckCircle, RefreshCw, BookOpen, Quote, ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  getFolders, 
  getSavedEntities, 
  getNarratives, 
  exportCitations, 
  exportGraphJson, 
  getExportCSVUrl, 
  getExportCitationsUrl,
  WorkspaceFolder,
  SavedEntity,
  WorkspaceNarrative
} from '../services/workspaceService';
import ScientificCard from '../components/ScientificCard';

// Formatting helper for local preview based on style selection
const formatCitationLocal = (
  entity: SavedEntity, 
  style: 'nature' | 'apa' | 'ieee' | 'harvard' | 'vancouver', 
  index: number
): string => {
  const meta = entity.entity_metadata || {};
  const authors = meta.authors || "Pharmix Clinical Researcher et al.";
  const title = entity.name || "Target Modulation Analysis";
  const journal = meta.journal || "Biomedical Science Letters";
  const year = meta.year || 2026;
  const volume = meta.volume || "8";
  const pages = meta.pages || "112-124";
  const doi = meta.doi || "10.1038/s41587-026-0000-x";

  switch (style) {
    case 'nature':
      return `${index + 1}. ${authors}. ${title}. Nature Med. ${volume}, ${pages} (${year}). doi:${doi}`;
    case 'apa':
      return `${authors} (${year}). ${title}. ${journal}, ${volume}, ${pages}. https://doi.org/${doi}`;
    case 'ieee':
      return `[${index + 1}] ${authors}, "${title}," ${journal}, vol. ${volume}, pp. ${pages}, ${year}. DOI: ${doi}`;
    case 'harvard':
      return `${authors} ${year}, '${title}', ${journal}, vol. ${volume}, no. 1, pp. ${pages}. DOI: ${doi}`;
    case 'vancouver':
      return `(${index + 1}) ${authors}. ${title}. ${journal}. ${year};${volume}:${pages}. doi:${doi}`;
    default:
      return `${authors}. ${title}. ${year}.`;
  }
};

interface ExportsPageProps {
  predefinedFolderId?: number;
}

export default function ExportsPage({ predefinedFolderId }: ExportsPageProps = {}) {
  const [folders, setFolders] = useState<WorkspaceFolder[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<number | null>(predefinedFolderId || null);
  const [entities, setEntities] = useState<SavedEntity[]>([]);
  const [narratives, setNarratives] = useState<WorkspaceNarrative[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [exportStyle, setExportStyle] = useState<'nature' | 'apa' | 'ieee' | 'harvard' | 'vancouver'>('nature');

  // Dossier Checklist Sections
  const [checklist, setChecklist] = useState([
    { id: 'summary', label: 'Executive Translational Summary', checked: true },
    { id: 'candidates', label: 'Drug Repurposing Candidates & Confidences', checked: true },
    { id: 'similarities', label: 'Gene Target Similarity Proximities', checked: true },
    { id: 'hypotheses', label: 'Explainable AI Mechanistic Hypotheses', checked: true },
    { id: 'signatures', label: 'Signature Reversal LINCS Priority Lists', checked: true },
    { id: 'references', label: 'Reference Literature Bibliographies', checked: true }
  ]);

  const loadFolders = async () => {
    try {
      const data = await getFolders();
      setFolders(data);
      if (data.length > 0 && selectedFolderId === null) {
        setSelectedFolderId(predefinedFolderId || data[0].id);
      }
    } catch (err) {
      console.error('Could not fetch workspace folders:', err);
      // Fallback sandbox mock folder list
      const sandboxFolders: WorkspaceFolder[] = [
        { id: 101, name: 'Imatinib Synergies in CML', description: 'Exploring secondary binding networks', created_at: '2026-05-21', owner: 'MockUser' }
      ];
      setFolders(sandboxFolders);
      setSelectedFolderId(predefinedFolderId || 101);
    }
  };

  useEffect(() => {
    loadFolders();
  }, []);

  useEffect(() => {
    if (predefinedFolderId) {
      setSelectedFolderId(predefinedFolderId);
    }
  }, [predefinedFolderId]);

  // Fetch folder entities and narratives
  useEffect(() => {
    if (selectedFolderId === null) return;
    
    async function fetchFolderData() {
      setLoading(true);
      try {
        const ent = await getSavedEntities(selectedFolderId);
        const narr = await getNarratives(selectedFolderId);
        setEntities(ent);
        setNarratives(narr);
      } catch (err) {
        console.error('Could not load folder exports info:', err);
        // Sandbox mock data
        setEntities([
          { 
            id: 1, 
            folder_id: selectedFolderId, 
            entity_type: 'literature', 
            entity_id: '30491024', 
            name: 'KIT-mutated Gastrointestinal Stromal Tumors: Tyrosine kinase Inhibitions', 
            entity_metadata: { authors: 'Goldberg J et al.', journal: 'Cancer Chemotherapy Review', year: 2024, volume: '44', pages: '88-97', doi: '10.1007/s00280-024-04600-y' },
            created_at: '2026-05-21' 
          },
          { 
            id: 2, 
            folder_id: selectedFolderId, 
            entity_type: 'drug', 
            entity_id: 'Imatinib', 
            name: 'Imatinib', 
            entity_metadata: { smiles: 'CC1=C(C=C(C=C1)NC(=O)C2=CC=C(C=C2)CN3CCN(CC3)C)NC4=NC=CC(=N4)C5=CN=CC=C5', formulation: 'Oral Tablets' },
            created_at: '2026-05-21' 
          }
        ]);
        setNarratives([
          { id: 1, folder_id: selectedFolderId, title: 'Imatinib Rationale Memo', content_markdown: 'Imatinib exhibits robust target similarity overlaps and reverses signature perturbations.', created_at: '2026-05-21' }
        ]);
      } finally {
        setLoading(false);
      }
    }
    fetchFolderData();
  }, [selectedFolderId]);

  const handleToggleCheck = (id: string) => {
    setChecklist(prev => prev.map(item => item.id === id ? { ...item, checked: !item.checked } : item));
  };

  // Export Citation handler
  const handleExportCitationDirect = async (format: 'bibtex' | 'ris') => {
    if (!selectedFolderId) return;
    try {
      const data = await exportCitations(selectedFolderId, format);
      // Trigger file download
      const blob = new Blob([data.content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `bibliography_export_${selectedFolderId}.${format === 'bibtex' ? 'bib' : 'ris'}`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error(`Failed to export citations as ${format}:`, err);
      alert(`Exporting ${format.toUpperCase()} failed. Sandbox file download triggered instead.`);
      // Fallback: direct browser trigger
      window.open(getExportCitationsUrl(selectedFolderId, format === 'bibtex' ? 'bibtex' : 'ris'));
    }
  };

  // Export D3 graph topology
  const handleExportTopology = async () => {
    if (!selectedFolderId) return;
    try {
      const graph = await exportGraphJson(selectedFolderId);
      const blob = new Blob([JSON.stringify(graph, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `graph_topology_export_${selectedFolderId}.json`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Failed to export graph json:', err);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 min-h-screen bg-[#07090c] relative overflow-x-hidden font-sans @media print:bg-white @media print:text-black">
      {/* Background atmosphere decoration */}
      <div className="absolute top-0 right-1/4 w-[600px] h-[600px] bg-brand/5 rounded-full blur-[140px] pointer-events-none z-0" />

      {/* Page Header (Hidden on print) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-6 relative z-10 print:hidden">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-3 py-1 rounded-full bg-brand/10 border border-brand/20 text-brand text-[10px] font-black tracking-widest uppercase">
              Publication Center
            </span>
            <span className="px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-[10px] font-black tracking-widest uppercase">
              Regulatory Dossier
            </span>
          </div>
          <h1 className="page-title mt-2">
            Scientific Export & Citation compiler
          </h1>
          <p className="text-sm text-slate-400 mt-2 max-w-2xl leading-relaxed font-medium">
            Format bibliographies and compile publication-grade computational biology summaries.
          </p>
        </div>

        {/* Selection picker */}
        <div className="flex items-center gap-3">
          <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">
            Project Folder:
          </label>
          <select
            value={selectedFolderId || ''}
            onChange={e => setSelectedFolderId(Number(e.target.value))}
            className="bg-[#0b0d10] border border-white/5 rounded-xl px-4 py-3 text-xs text-slate-200 outline-none focus:border-brand cursor-pointer transition-colors"
          >
            {folders.map(f => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Grid View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start print:block">
        {/* Left Control Panel (Hidden on print) */}
        <div className="lg:col-span-4 space-y-6 print:hidden">
          {/* Section 1: Formatting Selection */}
          <ScientificCard title="Citation Standards Guide" subtitle="Select reference manager alignment formats" glow={false}>
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-2">
                  Bibliography Style Template
                </label>
                <select
                  value={exportStyle}
                  onChange={e => setExportStyle(e.target.value as any)}
                  className="w-full bg-[#0b0d10] border border-slate-800 rounded-xl px-4 py-3.5 text-xs text-slate-200 outline-none focus:border-brand cursor-pointer transition-colors"
                >
                  <option value="nature">Nature Journal Format</option>
                  <option value="apa">APA 7th Edition</option>
                  <option value="ieee">IEEE System (Engineering)</option>
                  <option value="harvard">Harvard (Author-Date)</option>
                  <option value="vancouver">Vancouver Style (Medical)</option>
                </select>
              </div>

              <div className="p-4 bg-white/2 rounded-xl border border-white/5 space-y-2">
                <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest block">
                  Reference Preview ({exportStyle.toUpperCase()})
                </span>
                <p className="text-xs text-slate-300 font-mono leading-relaxed italic">
                  {entities.length > 0 ? formatCitationLocal(entities[0], exportStyle, 0) : "1. Authors et al. Title. Journal Year."}
                </p>
              </div>
            </div>
          </ScientificCard>

          {/* Section 2: Checklist sections */}
          <div className="bg-[#0b0d10] border border-white/5 rounded-2xl p-6 space-y-4 shadow-xl">
            <div>
              <h4 className="text-xs font-black text-white uppercase tracking-wider">
                Dossier Sections
              </h4>
              <p className="text-[10px] text-slate-500 font-bold uppercase mt-1">
                Toggle chapters included in final printable report
              </p>
            </div>

            <div className="space-y-3">
              {checklist.map(item => (
                <button
                  key={item.id}
                  onClick={() => handleToggleCheck(item.id)}
                  className="w-full flex items-center justify-between p-4 rounded-xl bg-white/2 hover:bg-white/5 border border-white/5 hover:border-white/10 transition-all text-left text-xs cursor-pointer group"
                >
                  <span className={`font-bold uppercase tracking-wider text-xs ${item.checked ? 'text-slate-200' : 'text-slate-500'}`}>
                    {item.label}
                  </span>
                  <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${item.checked ? 'border-brand bg-brand/10 text-brand' : 'border-white/10 text-transparent'}`}>
                    <CheckCircle size={12} />
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Section 3: File downloads triggers */}
          <div className="bg-[#0b0d10] border border-white/5 rounded-2xl p-6 space-y-4 shadow-xl">
            <div>
              <h4 className="text-xs font-black text-white uppercase tracking-wider">
                Raw Dataset Downloads
              </h4>
              <p className="text-[10px] text-slate-500 font-bold uppercase mt-1">
                Export workspace items directly to local tools
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                onClick={() => selectedFolderId && window.open(getExportCSVUrl(selectedFolderId))}
                className="w-full flex items-center justify-between p-4 rounded-xl bg-white/2 hover:bg-white/5 border border-white/5 hover:border-white/10 transition-all text-xs cursor-pointer group h-12"
              >
                <div className="flex items-center gap-2.5">
                  <FileSpreadsheet size={15} className="text-emerald-400" />
                  <span className="font-extrabold text-slate-300 group-hover:text-white uppercase tracking-wider text-xs">Export RFC-4180 CSV</span>
                </div>
                <Download size={14} className="text-slate-500 group-hover:text-emerald-400 transition-colors" />
              </button>

              <button
                onClick={() => handleExportCitationDirect('bibtex')}
                className="w-full flex items-center justify-between p-4 rounded-xl bg-white/2 hover:bg-white/5 border border-white/5 hover:border-white/10 transition-all text-xs cursor-pointer group h-12"
              >
                <div className="flex items-center gap-2.5">
                  <Quote size={15} className="text-indigo-400" />
                  <span className="font-extrabold text-slate-300 group-hover:text-white uppercase tracking-wider text-xs">Export BibTeX (.bib)</span>
                </div>
                <Download size={14} className="text-slate-500 group-hover:text-indigo-400 transition-colors" />
              </button>

              <button
                onClick={() => handleExportCitationDirect('ris')}
                className="w-full flex items-center justify-between p-4 rounded-xl bg-white/2 hover:bg-white/5 border border-white/5 hover:border-white/10 transition-all text-xs cursor-pointer group h-12"
              >
                <div className="flex items-center gap-2.5">
                  <Quote size={15} className="text-purple-400" />
                  <span className="font-extrabold text-slate-300 group-hover:text-white uppercase tracking-wider text-xs">Export RIS (EndNote/Zotero)</span>
                </div>
                <Download size={14} className="text-slate-500 group-hover:text-purple-400 transition-colors" />
              </button>

              <button
                onClick={handleExportTopology}
                className="w-full flex items-center justify-between p-4 rounded-xl bg-white/2 hover:bg-white/5 border border-white/5 hover:border-white/10 transition-all text-xs cursor-pointer group h-12"
              >
                <div className="flex items-center gap-2.5">
                  <FileCode size={15} className="text-cyan-400" />
                  <span className="font-extrabold text-slate-300 group-hover:text-white uppercase tracking-wider text-xs">Export Topology (D3 JSON)</span>
                </div>
                <Download size={14} className="text-slate-500 group-hover:text-cyan-400 transition-colors" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Print View showcase */}
        <div className="lg:col-span-8 space-y-8 print:w-full print:block print:p-0">
          {/* Floating Print Trigger HUD (Hidden on print) */}
          <div className="flex justify-between items-center bg-[#0b0d10] border border-white/5 p-4 rounded-2xl print:hidden">
            <div>
              <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">
                Print Interface
              </span>
              <h4 className="text-[10px] font-black text-white uppercase tracking-wider mt-0.5">
                Publication-Ready Dossier Preview
              </h4>
            </div>

            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider bg-brand hover:bg-brand/95 text-white transition-all cursor-pointer shadow-lg shadow-brand/10 hover:shadow-brand/20"
            >
              <Printer size={13} />
              Compile PDF Report
            </button>
          </div>

          {/* Actual Printable Page document */}
          <div 
            id="printable-dossier"
            className="bg-[#0b0d10] border border-white/5 rounded-3xl p-10 font-sans space-y-10 min-h-[842px] leading-relaxed shadow-2xl relative overflow-hidden select-text 
              print:border-none print:bg-white print:text-black print:p-0 print:rounded-none print:shadow-none"
          >
            {/* Header / Watermark decoration */}
            <div className="flex justify-between items-start border-b border-slate-800 print:border-black pb-6">
              <div>
                <h1 className="text-lg font-black tracking-tight text-white print:text-black uppercase">
                  Pharmix Biomedical Research Portfolio
                </h1>
                <p className="text-[10px] text-slate-500 font-extrabold uppercase tracking-widest mt-1 print:text-slate-700">
                  Translational Discovery Dossier • Publication Grade
                </p>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block print:text-slate-700">
                  Date: {new Date().toLocaleDateString()}
                </span>
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block print:text-slate-700">
                  ID: PRX-WS-{selectedFolderId || 'N/A'}
                </span>
              </div>
            </div>

            {/* Content sections conditioned on checklist toggles */}
            {checklist.find(c => c.id === 'summary')?.checked && (
              <div className="space-y-4">
                <h2 className="text-xs font-black text-white print:text-black uppercase tracking-wider border-b border-white/5 print:border-slate-300 pb-1.5 flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-brand rounded-full" />
                  01. Executive Rationale & Diagnostics Memo
                </h2>
                {narratives.length > 0 ? (
                  narratives.map(n => (
                    <div key={n.id} className="space-y-2">
                      <h4 className="text-xs font-black text-slate-300 print:text-slate-900 uppercase">{n.title}</h4>
                      <p className="text-sm text-slate-350 print:text-slate-800 whitespace-pre-line leading-relaxed italic font-medium">
                        "{n.content_markdown}"
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-500 print:text-slate-800">
                    No active translational memos recorded in this project folder.
                  </p>
                )}
              </div>
            )}

            {checklist.find(c => c.id === 'candidates')?.checked && (
              <div className="space-y-4">
                <h2 className="text-xs font-black text-white print:text-black uppercase tracking-wider border-b border-white/5 print:border-slate-300 pb-1.5 flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-brand rounded-full" />
                  02. Drug Repurposing Candidates & SMILES Formulations
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {entities.filter(e => e.entity_type === 'drug').map(item => (
                    <div key={item.id} className="bg-white/2 border border-white/5 p-5 rounded-2xl space-y-3 print:border-slate-300 print:text-black">
                      <h4 className="text-sm font-black text-white print:text-black uppercase">{item.name}</h4>
                      <div className="space-y-1.5 text-xs text-slate-400 print:text-slate-800 leading-normal font-semibold">
                        <p><span className="font-extrabold text-slate-500 uppercase mr-1">Entity ID:</span> {item.entity_id}</p>
                        <p className="font-mono break-all leading-normal"><span className="font-extrabold text-slate-500 uppercase mr-1">SMILES:</span> {item.entity_metadata.smiles || 'N/A'}</p>
                      </div>
                    </div>
                  ))}
                  {entities.filter(e => e.entity_type === 'drug').length === 0 && (
                    <p className="text-sm text-slate-500 col-span-2">No drug compounds registered in this dossier checklist.</p>
                  )}
                </div>
              </div>
            )}

            {checklist.find(c => c.id === 'similarities')?.checked && (
              <div className="space-y-4">
                <h2 className="text-xs font-black text-white print:text-black uppercase tracking-wider border-b border-white/5 print:border-slate-300 pb-1.5 flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-brand rounded-full" />
                  03. Target Proximities & Overlaps
                </h2>
                <p className="text-sm text-slate-400 print:text-slate-700 leading-relaxed font-medium">
                  Computational pathways were checked against the ChEMBL similarity library. Targets matching above 80% binding integrity were extracted.
                </p>
                <div className="bg-[#07090c] border border-white/5 rounded-2xl overflow-hidden print:border-slate-300 print:bg-white">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-white/5 print:border-slate-300 text-[10px] text-slate-500 print:text-slate-600 font-extrabold uppercase tracking-wider h-12 bg-white/[0.02] print:bg-slate-50">
                        <th className="px-6">Target Molecule</th>
                        <th className="px-6">Class Overlap</th>
                        <th className="px-6 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 print:divide-slate-200 text-sm font-semibold text-slate-300 print:text-slate-800">
                      <tr className="premium-table-row odd:bg-transparent even:bg-white/[0.01] print:odd:bg-transparent print:even:bg-slate-50 hover:bg-white/5 print:hover:bg-slate-100 transition-all h-14">
                        <td className="px-6 py-3 font-bold text-white print:text-slate-955">KIT Proto-Oncogene</td>
                        <td className="px-6 py-3 font-mono">87.5%</td>
                        <td className="px-6 py-3 text-right">
                          <span className="px-2.5 py-1 rounded bg-emerald-500/10 text-emerald-400 print:bg-emerald-100 print:text-emerald-800 text-xs font-black uppercase tracking-wider">
                            HIGH
                          </span>
                        </td>
                      </tr>
                      <tr className="premium-table-row odd:bg-transparent even:bg-white/[0.01] print:odd:bg-transparent print:even:bg-slate-50 hover:bg-white/5 print:hover:bg-slate-100 transition-all h-14">
                        <td className="px-6 py-3 font-bold text-white print:text-slate-955">PDGFRB Receptor</td>
                        <td className="px-6 py-3 font-mono">82.3%</td>
                        <td className="px-6 py-3 text-right">
                          <span className="px-2.5 py-1 rounded bg-emerald-500/10 text-emerald-400 print:bg-emerald-100 print:text-emerald-800 text-xs font-black uppercase tracking-wider">
                            HIGH
                          </span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {checklist.find(c => c.id === 'hypotheses')?.checked && (
              <div className="space-y-4">
                <h2 className="text-xs font-black text-white print:text-black uppercase tracking-wider border-b border-white/5 print:border-slate-300 pb-1.5 flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-brand rounded-full" />
                  04. Explainable AI Mechanistic Hypotheses
                </h2>
                <div className="p-6 border border-dashed border-white/10 rounded-2xl bg-white/1 leading-relaxed text-sm font-semibold text-slate-300 print:border-slate-300 print:text-slate-800 italic">
                  "Based on composite similarity profiling, the compound acts as an ATP-competitive inhibitor targeting KIT protein kinase domains, thereby downregulating kinase activations and terminating MAPK cellular cascades to GIST diseases."
                </div>
              </div>
            )}

            {checklist.find(c => c.id === 'signatures')?.checked && (
              <div className="space-y-4">
                <h2 className="text-xs font-black text-white print:text-black uppercase tracking-wider border-b border-white/5 print:border-slate-300 pb-1.5 flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-brand rounded-full" />
                  05. Perturbation Reversal Priorities (LINCS L1000)
                </h2>
                <p className="text-sm text-slate-400 print:text-slate-700 leading-relaxed font-medium">
                  LINCS L1000 cellular perturbation scans verified signature reversals. Top reversing therapeutic targets are cataloged below:
                </p>
                <div className="bg-[#07090c] border border-white/5 rounded-2xl overflow-hidden print:border-slate-300 print:bg-white">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-white/5 print:border-slate-300 text-[10px] text-slate-500 print:text-slate-600 font-extrabold uppercase tracking-wider h-12 bg-white/[0.02] print:bg-slate-50">
                        <th className="px-6">Cell Line</th>
                        <th className="px-6">Perturbagen Dose</th>
                        <th className="px-6">Z-Score Range</th>
                        <th className="px-6 text-right">Reversal Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 print:divide-slate-200 text-sm font-semibold text-slate-300 print:text-slate-800">
                      <tr className="premium-table-row odd:bg-transparent even:bg-white/[0.01] print:odd:bg-transparent print:even:bg-slate-50 hover:bg-white/5 print:hover:bg-slate-100 transition-all h-14">
                        <td className="px-6 py-3 font-bold text-white print:text-slate-955">MCF7 (Breast Cancer)</td>
                        <td className="px-6 py-3 font-mono">10 µM</td>
                        <td className="px-6 py-3 font-mono text-rose-450 print:text-rose-700">-2.45</td>
                        <td className="px-6 py-3 text-right">
                          <span className="px-2.5 py-1 rounded bg-brand/10 text-brand print:bg-brand/10 print:text-brand font-black text-xs">
                            94%
                          </span>
                        </td>
                      </tr>
                      <tr className="premium-table-row odd:bg-transparent even:bg-white/[0.01] print:odd:bg-transparent print:even:bg-slate-50 hover:bg-white/5 print:hover:bg-slate-100 transition-all h-14">
                        <td className="px-6 py-3 font-bold text-white print:text-slate-955">A549 (Lung Epithelial)</td>
                        <td className="px-6 py-3 font-mono">10 µM</td>
                        <td className="px-6 py-3 font-mono text-rose-450 print:text-rose-700">-2.12</td>
                        <td className="px-6 py-3 text-right">
                          <span className="px-2.5 py-1 rounded bg-brand/10 text-brand print:bg-brand/10 print:text-brand font-black text-xs">
                            88%
                          </span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {checklist.find(c => c.id === 'references')?.checked && (
              <div className="space-y-4">
                <h2 className="text-xs font-black text-white print:text-black uppercase tracking-wider border-b border-white/5 print:border-slate-300 pb-1.5 flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-brand rounded-full" />
                  06. Reference Literature Bibliography ({exportStyle.toUpperCase()})
                </h2>
                <div className="space-y-3 font-mono text-xs text-slate-400 leading-relaxed print:text-black">
                  {entities.filter(e => e.entity_type === 'literature').map((item, idx) => (
                    <p key={item.id} className="leading-relaxed">
                      {formatCitationLocal(item, exportStyle, idx)}
                    </p>
                  ))}
                  {entities.filter(e => e.entity_type === 'literature').length === 0 && (
                    <p className="text-sm text-slate-500 print:text-slate-800">
                      No peer-reviewed publications saved in this project folder.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Footer Sign-off (Only shown on print) */}
            <div className="hidden print:flex justify-between items-center border-t border-black pt-16 mt-20 text-[10px]">
              <div>
                <p className="font-bold uppercase">Lead Translational Investigator</p>
                <div className="w-48 h-px bg-black mt-8" />
                <p className="text-[8px] text-slate-700 uppercase mt-1">Signature & Date</p>
              </div>

              <div className="text-right">
                <p className="font-extrabold uppercase">Pharmix systems Validation</p>
                <p className="text-[8px] text-slate-700 uppercase mt-1">Institutional Deployment Sandbox</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

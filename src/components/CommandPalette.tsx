import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Compass, Activity, Network, Layers, BookOpen, Share2, FileText, Settings, ShieldAlert, Cpu } from 'lucide-react';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

interface CommandItem {
  id: string;
  category: 'Pages & Workspaces' | 'System Controls';
  title: string;
  description: string;
  action: () => void;
  icon: any;
}

export default function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  // Close palette on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const commands: CommandItem[] = [
    {
      id: 'dash',
      category: 'Pages & Workspaces',
      title: 'Platform Dashboard',
      description: 'Overview of active biomedical telemetry and index metrics.',
      icon: Cpu,
      action: () => { navigate('/dashboard'); onClose(); }
    },
    {
      id: 'analyze',
      category: 'Pages & Workspaces',
      title: 'Drug Analyzer',
      description: 'Scrape, resolve, and analyze molecular drug-target network cascades.',
      icon: Activity,
      action: () => { navigate('/analyzer'); onClose(); }
    },
    {
      id: 'repurpose',
      category: 'Pages & Workspaces',
      title: 'Repurpose Explorer',
      description: 'Discover hidden therapeutic opportunities using tunable scoring sliders.',
      icon: Compass,
      action: () => { navigate('/repurpose'); onClose(); }
    },
    {
      id: 'transcriptomics',
      category: 'Pages & Workspaces',
      title: 'Transcriptomic Reversal Lab',
      description: 'Align custom GEO signatures against LINCS database perturbators.',
      icon: Layers,
      action: () => { navigate('/transcriptomics'); onClose(); }
    },
    {
      id: 'semantic',
      category: 'Pages & Workspaces',
      title: 'Semantic Vector Search',
      description: 'Multi-hop vector intersections and hidden relationship retrievals.',
      icon: Search,
      action: () => { navigate('/semantic-search'); onClose(); }
    },
    {
      id: 'hypo',
      category: 'Pages & Workspaces',
      title: 'Hypothesis Engine',
      description: 'Assemble explainable evidence chains and safety contradiction reviews.',
      icon: Share2,
      action: () => { navigate('/hypothesis'); onClose(); }
    },
    {
      id: 'workspace',
      category: 'Pages & Workspaces',
      title: 'Research Workspaces',
      description: 'Crate annotation folders, draft narratives, and collect comparisons.',
      icon: BookOpen,
      action: () => { navigate('/workspaces'); onClose(); }
    },
    {
      id: 'graph',
      category: 'Pages & Workspaces',
      title: 'Graph Explorer',
      description: 'Fullscreen force-directed biological network sandbox canvas.',
      icon: Network,
      action: () => { navigate('/graph'); onClose(); }
    },
    {
      id: 'exports',
      category: 'Pages & Workspaces',
      title: 'Scientific Export Center',
      description: 'Render double-column printable dossiers and BibTeX citations.',
      icon: FileText,
      action: () => { navigate('/exports'); onClose(); }
    },
    {
      id: 'reset-vector',
      category: 'System Controls',
      title: 'Reset Vector Cache',
      description: 'Wipe all cached embedding files and restart persistent SQLite vector store.',
      icon: ShieldAlert,
      action: async () => {
        if (confirm("Are you sure you want to wipe the SQLite vector database cache?")) {
          try {
            const apiBase = import.meta.env.VITE_API_BASE_URL || "";
            const response = await fetch(`${apiBase}/api/vector/reset`, { method: "POST" });
            if (response.ok) alert("SQLite Vector Database wipe successful.");
          } catch (err) {
            alert("Reset failed: " + err);
          }
        }
        onClose();
      }
    }
  ];

  const filteredCommands = commands.filter(item => 
    item.title.toLowerCase().includes(query.toLowerCase()) || 
    item.description.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4 select-none">
          {/* Backdrop Layer */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.6 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#040608] backdrop-blur-md"
          />

          {/* Palette Dialog Box */}
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="relative w-full max-w-xl bg-[#0b0d10]/95 border border-white/8 rounded-2xl overflow-hidden shadow-2xl flex flex-col backdrop-blur-xl"
            style={{
              boxShadow: '0 25px 70px -10px rgba(0,0,0,0.9), inset 0 1px 0 0 rgba(255,255,255,0.06)',
            }}
          >
            {/* Input Header */}
            <div className="flex items-center gap-3.5 px-5 py-4 border-b border-white/5">
              <Search size={18} className="text-slate-500" />
              <input
                type="text"
                placeholder="Type a command or choose a workspace..."
                autoFocus
                className="w-full bg-transparent outline-none text-sm text-white placeholder-slate-500 font-medium"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <span className="text-[9px] font-black text-slate-500 bg-white/5 border border-white/5 px-2 py-0.5 rounded-md uppercase tracking-wider">
                Esc
              </span>
            </div>

            {/* Scrollable Results Area */}
            <div className="max-h-[360px] overflow-y-auto p-2 scrollbar-thin space-y-3.5">
              {filteredCommands.length > 0 ? (
                // Group commands by Category
                ['Pages & Workspaces', 'System Controls'].map(category => {
                  const catItems = filteredCommands.filter(i => i.category === category);
                  if (catItems.length === 0) return null;

                  return (
                    <div key={category} className="space-y-1">
                      <h4 className="text-[9px] font-black text-slate-500 uppercase tracking-widest px-3 py-1">
                        {category}
                      </h4>
                      {catItems.map(item => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.id}
                            onClick={item.action}
                            className="w-full flex items-start gap-4 p-3 rounded-xl hover:bg-white/5 border border-transparent hover:border-white/5 transition-all text-left group cursor-pointer"
                          >
                            <div className="p-2 rounded-lg bg-white/5 border border-white/5 text-slate-400 group-hover:text-brand group-hover:bg-brand/10 group-hover:border-brand/20 transition-all flex-shrink-0">
                              <Icon size={14} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-[11.5px] font-bold text-white group-hover:text-brand transition-colors">
                                {item.title}
                              </div>
                              <p className="text-[10px] text-slate-500 group-hover:text-slate-400 transition-colors mt-0.5 leading-relaxed font-semibold">
                                {item.description}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })
              ) : (
                <div className="py-12 text-center text-xs text-slate-500 font-medium select-none">
                  No matching workspace commands discovered.
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

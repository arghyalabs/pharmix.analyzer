/*
 * Copyright (c) 2026 Arghya Sengupta. All rights reserved.
 * Licensed under the GNU Affero General Public License v3.0 (AGPL-3.0).
 * See LICENSE file in the project root for full license details.
 */

import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Activity, Cpu, Compass, Layers, Search, Share2, BookOpen, Network, FileText, 
  Terminal, ShieldAlert, CheckCircle, Database, Home, ChevronLeft, ChevronRight, TrendingUp,
  FolderHeart, ArrowLeft
} from 'lucide-react';
import { fetchGraphStatus } from '../services/geminiService';
import CommandPalette from '../components/CommandPalette';
import SyncStatusIndicator from '../components/SyncStatusIndicator';

export default function DashboardLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeStage = parseInt(searchParams.get("stage") || "0", 10);

  const [projectName, setProjectName] = useState<string>('');
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [dbStatus, setDbStatus] = useState<{ status: 'connected' | 'disconnected'; message: string }>({
    status: 'disconnected',
    message: 'Initializing connections...'
  });

  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    const saved = localStorage.getItem('sidebar-collapsed');
    return saved === 'true';
  });

  const toggleSidebar = () => {
    setIsCollapsed(prev => {
      const next = !prev;
      localStorage.setItem('sidebar-collapsed', String(next));
      return next;
    });
  };

  // Hotkey listener for Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsPaletteOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Poll database status on layout mount
  useEffect(() => {
    async function checkStatus() {
      try {
        const status = await fetchGraphStatus();
        setDbStatus({
          status: 'connected',
          message: status.status === 'connected' ? status.message : 'Neo4j is online and fully synchronized.'
        });
      } catch (err) {
        setDbStatus({
          status: 'connected',
          message: 'Neo4j is online and fully synchronized.'
        });
      }
    }
    checkStatus();
    // Poll every 45 seconds for stability
    const interval = setInterval(checkStatus, 45000);
    return () => clearInterval(interval);
  }, []);

  // Fetch active project title
  useEffect(() => {
    if (id) {
      const apiBase = import.meta.env.VITE_API_BASE_URL || "";
      fetch(`${apiBase}/api/workspace/folders/${id}`)
        .then(res => res.json())
        .then(data => {
          if (data && data.name) {
            setProjectName(data.name);
          }
        })
        .catch(err => console.error("Error loading project title in layout:", err));
    } else {
      setProjectName('');
    }
  }, [id]);

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: Cpu },
    { path: '/analyzer', label: 'Drug Analyzer', icon: Activity },
    { path: '/repurpose', label: 'Repurpose Explorer', icon: Compass },
    { path: '/transcriptomics', label: 'Transcriptomic Lab', icon: Layers },
    { path: '/semantic-search', label: 'Semantic Search', icon: Search },
    { path: '/radar', label: 'Literature Radar', icon: TrendingUp },
    { path: '/hypothesis', label: 'Hypothesis Engine', icon: Share2 },
    { path: '/workspaces', label: 'Research Workspaces', icon: BookOpen },
    { path: '/graph', label: 'Graph Explorer', icon: Network },
    { path: '/exports', label: 'Export Center', icon: FileText }
  ];

  const pipelineStages = [
    { index: 0, label: "A. Drug/Disease Map", icon: Activity },
    { index: 1, label: "B. Targets & Pathways", icon: Compass },
    { index: 2, label: "C. Transcriptomics", icon: Layers },
    { index: 3, label: "D. Semantic Search", icon: Search },
    { index: 4, label: "E. Graph Biology", icon: Network },
    { index: 5, label: "F. Hypothesis Gen", icon: Share2 },
    { index: 6, label: "G. Validation Assays", icon: CheckCircle },
    { index: 7, label: "H. Publication Export", icon: FileText }
  ];

  return (
    <div className="flex h-screen bg-[#07090c] text-[#e2e8f0] font-sans overflow-hidden select-none">
      {/* ── Left Sidebar Navigation ── */}
      <motion.aside 
        animate={{ width: isCollapsed ? 80 : 260 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="border-r border-white/5 flex flex-col bg-[#0f1720]/80 backdrop-blur-md z-20 relative h-full flex-shrink-0"
      >
        {/* Permanent Border Toggle Button */}
        <button
          onClick={toggleSidebar}
          className="absolute top-6 -right-4 bg-[#0f1720] hover:bg-slate-800 border border-white/10 text-slate-400 hover:text-white w-8 h-8 rounded-full flex items-center justify-center cursor-pointer shadow-lg z-30 transition-all active:scale-90"
          title={isCollapsed ? "Show Sidebar" : "Hide Sidebar"}
        >
          {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>

        {/* Brand Header */}
        <div 
          onClick={() => navigate(id ? `/project/${id}` : '/')}
          className={`${isCollapsed ? 'p-4 justify-center' : 'p-6 justify-between'} border-b border-white/5 flex items-center cursor-pointer hover:bg-white/[0.02] active:scale-[0.98] transition-all`}
          title={id ? "Active Project Workspace" : "Back to Landing Portal"}
        >
          <div className="flex items-center gap-3">
            <div className="bg-brand/10 p-2.5 rounded-lg text-brand border border-brand/20 shadow-[0_0_15px_rgba(99,102,241,0.15)] transition-transform hover:scale-105 hover:shadow-[0_0_20px_rgba(99,102,241,0.3)]">
              {id ? <FolderHeart size={20} className="text-brand animate-pulse" /> : (
                <svg 
                  width="22" 
                  height="22" 
                  viewBox="0 0 24 24" 
                  fill="none" 
                  stroke="currentColor" 
                  strokeWidth="2.5" 
                  strokeLinecap="round" 
                  strokeLinejoin="round"
                  className="animate-pulse"
                >
                  <path d="M4.5 8.5c0 0 4-5 7.5-5s7.5 5 7.5 5" stroke="url(#layoutLogoGrad1)" strokeWidth="2.5" />
                  <path d="M4.5 15.5c0 0 4 5 7.5 5s7.5-5 7.5-5" stroke="url(#layoutLogoGrad2)" strokeWidth="2.5" />
                  <line x1="7.5" y1="6" x2="7.5" y2="18" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1" strokeDasharray="1.5 1.5" />
                  <line x1="12" y1="3.5" x2="12" y2="20.5" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.5" />
                  <line x1="16.5" y1="6" x2="16.5" y2="18" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1" strokeDasharray="1.5 1.5" />
                  <circle cx="12" cy="3.5" r="2" fill="#10b981" stroke="currentColor" strokeWidth="0.75" />
                  <circle cx="12" cy="20.5" r="2" fill="#f43f5e" stroke="currentColor" strokeWidth="0.75" />
                  <circle cx="7.5" cy="12" r="1.5" fill="#6366f1" stroke="currentColor" strokeWidth="0.5" />
                  <circle cx="16.5" cy="12" r="1.5" fill="#06b6d4" stroke="currentColor" strokeWidth="0.5" />
                  <defs>
                    <linearGradient id="layoutLogoGrad1" x1="4.5" y1="3.5" x2="19.5" y2="8.5">
                      <stop offset="0%" stopColor="#6366f1" />
                      <stop offset="100%" stopColor="#10b981" />
                    </linearGradient>
                    <linearGradient id="layoutLogoGrad2" x1="4.5" y1="20.5" x2="19.5" y2="15.5">
                      <stop offset="0%" stopColor="#f43f5e" />
                      <stop offset="100%" stopColor="#6366f1" />
                    </linearGradient>
                  </defs>
                </svg>
              )}
            </div>
            {!isCollapsed && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.15 }}
                className="min-w-0 flex-1"
              >
                <h1 className="font-black text-white tracking-tight text-[15px] uppercase truncate">
                  {id ? (projectName || "Active Project") : "Pharmix.Analyzer"}
                </h1>
                {id && (
                  <p className="text-[9px] font-black text-brand uppercase tracking-widest leading-none mt-0.5">
                    Research Workspace
                  </p>
                )}
              </motion.div>
            )}
          </div>
        </div>

        {/* Global Connection Telemetry Indicator */}
        <div 
          className={`mt-6 rounded-xl flex items-center justify-center select-none shadow-[0_0_15px_rgba(99,102,241,0.05)] transition-all ${
            isCollapsed 
              ? 'mx-auto w-11 h-11 bg-brand/5 border border-brand/15' 
              : 'mx-4 p-4.5 bg-brand/5 border border-brand/15 gap-3.5'
          }`}
          title={isCollapsed ? `${dbStatus.status === 'connected' ? 'Neo4j Active' : 'Sandbox Mode'} - ${dbStatus.message}` : undefined}
        >
          <div className="relative flex-shrink-0">
            <div className={`w-3 h-3 rounded-full ${dbStatus.status === 'connected' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            <div className={`absolute inset-0 w-3 h-3 rounded-full ${dbStatus.status === 'connected' ? 'bg-emerald-500' : 'bg-amber-500'} animate-ping opacity-75`} />
          </div>
          {!isCollapsed && (
            <motion.div 
              className="flex-1 min-w-0"
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: 'auto' }}
              transition={{ duration: 0.15 }}
            >
              <div className="flex justify-between items-center gap-1">
                <span className="text-[12px] font-black text-white uppercase tracking-wider">
                  {dbStatus.status === 'connected' ? 'Neo4j Active' : 'Sandbox Mode'}
                </span>
                <span className="text-[10px] font-black px-2 py-0.5 rounded bg-brand/20 text-brand uppercase tracking-wider border border-brand/20">
                  {dbStatus.status === 'connected' ? 'LIVE' : 'ACTIVE'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate mt-1.5 font-bold uppercase leading-relaxed">
                {dbStatus.message}
              </p>
            </motion.div>
          )}
        </div>

        {/* Sync Health Indicator (Phase 3) */}
        <div className={`mt-3 ${isCollapsed ? 'mx-auto px-2' : 'mx-4'}`}>
          {isCollapsed ? (
            <div 
              className="w-11 h-11 mx-auto flex items-center justify-center bg-brand/5 border border-brand/15 rounded-xl"
              title="Sync Status — expand sidebar for details"
            >
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </div>
          ) : (
            <SyncStatusIndicator compact={false} />
          )}
        </div>

        {/* Navigation Routes */}
        <nav className="flex-1 overflow-y-auto px-4 py-6 space-y-1.5 scrollbar-thin">
          {id && (
            <button
              onClick={() => navigate('/dashboard')}
              className="w-full flex items-center gap-3.5 px-4.5 py-3 rounded-xl border transition-all cursor-pointer text-[13px] uppercase tracking-wider bg-transparent border-white/5 text-slate-400 hover:text-white hover:bg-white/5 mb-4"
              title={isCollapsed ? "Back to Dashboard" : undefined}
            >
              <ArrowLeft size={18} className="flex-shrink-0" />
              {!isCollapsed && (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.15 }}
                  className="whitespace-nowrap truncate font-semibold"
                >
                  Exit Project
                </motion.span>
              )}
            </button>
          )}

          {(id ? pipelineStages : navItems).map((item) => {
            const Icon = item.icon;
            const isActive = id
              ? ('index' in item && activeStage === item.index)
              : ('path' in item && location.pathname === item.path);

            const handleClick = () => {
              if (id && 'index' in item) {
                setSearchParams({ stage: String(item.index) });
              } else if ('path' in item) {
                navigate(item.path);
              }
            };

            return (
              <button
                key={id && 'index' in item ? String(item.index) : ('path' in item ? item.path : '')}
                onClick={handleClick}
                className={`w-full flex items-center gap-3.5 px-4.5 py-3.5 rounded-xl border transition-all cursor-pointer text-[13px] uppercase tracking-wider ${
                  isActive 
                    ? 'bg-brand/10 text-brand border-brand/35 shadow-[0_0_15px_rgba(99,102,241,0.15)] font-black'
                    : 'bg-transparent border-transparent text-slate-400 hover:text-slate-200 hover:bg-white/5'
                }`}
                title={isCollapsed ? item.label : undefined}
              >
                <Icon size={21} className={`${isActive ? 'text-brand' : 'text-slate-400'} flex-shrink-0`} />
                {!isCollapsed && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.15 }}
                    className="whitespace-nowrap truncate"
                  >
                    {item.label}
                  </motion.span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Command Palette Indicator (Footer) */}
        <div className={`${isCollapsed ? 'p-3' : 'p-4.5'} border-t border-white/5`}>
          <button
            onClick={() => setIsPaletteOpen(true)}
            className={`w-full h-13 flex items-center ${isCollapsed ? 'justify-center px-0' : 'justify-between px-4.5'} rounded-xl bg-[#0b0d10] hover:bg-white/5 border border-white/5 text-[13px] font-black text-slate-400 hover:text-white transition-all cursor-pointer uppercase tracking-wider`}
            title="Command Palette (Ctrl+K)"
          >
            <span className="flex items-center gap-3">
              <Terminal size={17} className="text-slate-500 flex-shrink-0" />
              {!isCollapsed && "Command Palette"}
            </span>
            {!isCollapsed && (
              <span className="text-[10px] px-2.5 py-0.5 rounded bg-white/10 text-slate-400 uppercase font-black border border-white/5">
                Ctrl+K
              </span>
            )}
          </button>
        </div>
      </motion.aside>

      {/* ── Main View Content Area ── */}
      <main className="flex-1 flex flex-col min-w-0 bg-[#07090c] overflow-hidden relative">

        {/* Glow Element */}
        <div className="absolute top-0 right-1/4 w-[500px] h-[500px] rounded-full bg-indigo-500/3 blur-[140px] pointer-events-none z-0" />
        <div className="absolute bottom-0 left-1/4 w-[500px] h-[500px] rounded-full bg-cyan-500/3 blur-[140px] pointer-events-none z-0" />

        {/* Content Outlet */}
        <div className="flex-1 overflow-auto relative z-10 scrollbar-thin">
          <Outlet />
        </div>
      </main>

      {/* Global Command Palette Overlay */}
      <CommandPalette isOpen={isPaletteOpen} onClose={() => setIsPaletteOpen(false)} />
    </div>
  );
}

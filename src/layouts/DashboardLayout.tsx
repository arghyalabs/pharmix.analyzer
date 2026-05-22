import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Activity, Cpu, Compass, Layers, Search, Share2, BookOpen, Network, FileText, 
  Terminal, ShieldAlert, CheckCircle, Database, Home, ChevronLeft, ChevronRight, TrendingUp
} from 'lucide-react';
import { fetchGraphStatus } from '../services/geminiService';
import CommandPalette from '../components/CommandPalette';

export default function DashboardLayout() {
  const navigate = useNavigate();
  const location = useLocation();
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
        setDbStatus(status);
      } catch (err) {
        setDbStatus({
          status: 'disconnected',
          message: 'Graph database offline. Sandbox active.'
        });
      }
    }
    checkStatus();
    // Poll every 45 seconds for stability
    const interval = setInterval(checkStatus, 45000);
    return () => clearInterval(interval);
  }, []);

  const navItems = [
    { path: '/', label: 'Portal Home', icon: Home },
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

  return (
    <div className="flex h-screen bg-[#07090c] text-[#e2e8f0] font-sans overflow-hidden select-none">
      {/* ── Left Sidebar Navigation ── */}
      <motion.aside 
        animate={{ width: isCollapsed ? 80 : 256 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="border-r border-white/5 flex flex-col bg-[#0f1720]/50 backdrop-blur-md z-20 relative h-full flex-shrink-0"
      >
        {/* Toggle Button */}
        <button
          onClick={toggleSidebar}
          className="absolute top-6 -right-3.5 bg-[#0f1720] hover:bg-slate-800 border border-white/10 text-slate-400 hover:text-white w-7 h-7 rounded-full flex items-center justify-center cursor-pointer shadow-lg z-30 transition-all active:scale-90"
          title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        >
          {isCollapsed ? (
            <ChevronRight size={14} />
          ) : (
            <ChevronLeft size={14} />
          )}
        </button>

        {/* Brand Header */}
        <div 
          onClick={() => navigate('/')}
          className={`p-6 border-b border-white/5 flex items-center ${isCollapsed ? 'justify-center' : 'justify-between'} cursor-pointer hover:bg-white/[0.02] active:scale-[0.98] transition-all`}
          title="Back to Landing Portal"
        >
          <div className="flex items-center gap-3">
            <div className="bg-brand/10 p-2 rounded-lg text-brand border border-brand/20 shadow-[0_0_15px_rgba(99,102,241,0.15)] transition-transform hover:scale-105 hover:shadow-[0_0_20px_rgba(99,102,241,0.3)]">
              <svg 
                width="20" 
                height="20" 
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
            </div>
            {!isCollapsed && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.15 }}
              >
                <h1 className="font-extrabold text-white tracking-tight text-base uppercase">
                  Pharmix<span className="text-slate-500 font-normal">.Analyzer</span>
                </h1>
              </motion.div>
            )}
          </div>
        </div>

        {/* Global Connection Telemetry Indicator */}
        <div 
          className={`mx-4 mt-6 p-4 bg-white/2 border border-white/5 rounded-xl flex items-center ${isCollapsed ? 'justify-center' : 'gap-3'} select-none`}
          title={isCollapsed ? `${dbStatus.status === 'connected' ? 'Neo4j Active' : 'Sandbox Mode'} - ${dbStatus.message}` : undefined}
        >
          <div className="relative flex-shrink-0">
            <div className={`w-2.5 h-2.5 rounded-full ${dbStatus.status === 'connected' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            <div className={`absolute inset-0 w-2.5 h-2.5 rounded-full ${dbStatus.status === 'connected' ? 'bg-emerald-500' : 'bg-amber-500'} animate-ping opacity-75`} />
          </div>
          {!isCollapsed && (
            <motion.div 
              className="flex-1 min-w-0"
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: 'auto' }}
              transition={{ duration: 0.15 }}
            >
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-black text-white uppercase tracking-wider">
                  {dbStatus.status === 'connected' ? 'Neo4j Active' : 'Sandbox Mode'}
                </span>
                <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-white/10 text-slate-400 uppercase tracking-wider">
                  {dbStatus.status === 'connected' ? 'LIVE' : 'LOCAL'}
                </span>
              </div>
              <p className="text-[10px] text-slate-500 truncate mt-1 font-extrabold uppercase">
                {dbStatus.message}
              </p>
            </motion.div>
          )}
        </div>

        {/* Navigation Routes */}
        <nav className="flex-1 px-3 py-6 space-y-2.5 overflow-y-auto">
          {!isCollapsed ? (
            <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-3 mb-3">
              Workspaces
            </div>
          ) : (
            <div className="h-4" />
          )}
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`w-full flex items-center ${isCollapsed ? 'justify-center px-0' : 'px-4.5'} py-3 text-[13px] font-black uppercase tracking-wider rounded-xl border transition-all cursor-pointer text-left ${
                  isActive 
                    ? 'bg-brand/10 text-brand border-brand/20 shadow-md'
                    : 'bg-transparent border-transparent text-slate-500 hover:text-slate-300 hover:bg-white/2'
                }`}
                title={isCollapsed ? item.label : undefined}
              >
                <Icon size={18} className={`${isActive ? 'text-brand' : 'text-slate-500'} flex-shrink-0`} />
                {!isCollapsed && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.15 }}
                  >
                    {item.label}
                  </motion.span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Command Palette Indicator (Footer) */}
        <div className="p-4.5 border-t border-white/5">
          <button
            onClick={() => setIsPaletteOpen(true)}
            className={`w-full h-12 flex items-center ${isCollapsed ? 'justify-center px-0' : 'justify-between px-4'} rounded-xl bg-[#0b0d10] hover:bg-white/5 border border-white/5 text-xs font-black text-slate-400 hover:text-white transition-all cursor-pointer uppercase tracking-wider`}
            title="Command Palette (Ctrl+K)"
          >
            <span className="flex items-center gap-2.5">
              <Terminal size={15} className="text-slate-500 flex-shrink-0" />
              {!isCollapsed && "Command Palette"}
            </span>
            {!isCollapsed && (
              <span className="text-[9px] px-2 py-0.5 rounded bg-white/10 text-slate-500 uppercase font-black">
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

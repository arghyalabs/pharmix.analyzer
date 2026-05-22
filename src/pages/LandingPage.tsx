import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Activity, 
  ArrowRight, 
  Shield, 
  Database, 
  Compass, 
  BookOpen, 
  Layers, 
  Terminal, 
  Sliders, 
  Award, 
  AlertTriangle, 
  Sparkles, 
  TrendingUp, 
  GitBranch, 
  Network,
  RefreshCw, 
  HelpCircle, 
  ShieldAlert, 
  Check, 
  X, 
  ChevronRight, 
  Bookmark, 
  Clock, 
  User, 
  Share2, 
  FileText, 
  ThumbsUp, 
  Play, 
  Cpu, 
  FileCode,
  Mail,
  ExternalLink,
  ClipboardCheck,
  Clipboard,
  Linkedin
} from 'lucide-react';

export default function LandingPage() {
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activeDemo, setActiveDemo] = useState<'repurpose' | 'transcript' | 'graph' | 'hypothesis'>('repurpose');
  const [activeStep, setActiveStep] = useState<number>(1);
  const [copied, setCopied] = useState<boolean>(false);

  // Background AlphaFold-inspired molecular double-helix & mesh animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // Drifting molecular nodes
    const particles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
      color: string;
      pulseSpeed: number;
      pulsePhase: number;
    }> = [];
    const count = 45;

    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.15,
        vy: (Math.random() - 0.5) * 0.15,
        radius: Math.random() * 2.2 + 0.8,
        color: i % 3 === 0 ? 'rgba(99, 102, 241, 0.22)' : i % 3 === 1 ? 'rgba(16, 185, 129, 0.22)' : 'rgba(6, 182, 212, 0.22)',
        pulseSpeed: 0.008 + Math.random() * 0.015,
        pulsePhase: Math.random() * Math.PI * 2,
      });
    }

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    let phase = 0;

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      // 1. Draw Breathing Mesh Grids
      const breathingOpacity = 0.008 + Math.abs(Math.cos(phase * 0.3)) * 0.007;
      ctx.strokeStyle = `rgba(255, 255, 255, ${breathingOpacity})`;
      ctx.lineWidth = 0.8;
      const step = 90;
      for (let x = 0; x < width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // 2. Draw AlphaFold-Inspired Double-Helix Molecular Strings
      const helixCount = 2;
      for (let h = 0; h < helixCount; h++) {
        const amplitude = 50 + h * 22;
        const frequency = 0.0022 + h * 0.0008;
        const centerY = height * (0.42 + h * 0.18);
        const wavePhase = phase * (0.6 + h * 0.3);
        const color1 = h === 0 ? 'rgba(99, 102, 241, 0.14)' : 'rgba(6, 182, 212, 0.12)';
        const color2 = h === 0 ? 'rgba(16, 185, 129, 0.14)' : 'rgba(99, 102, 241, 0.12)';
        const connectionColor = `rgba(255, 255, 255, ${0.016 - h * 0.005})`;

        ctx.lineWidth = 1.2 - h * 0.4;
        const xStep = 38;
        for (let x = 0; x < width + xStep; x += xStep) {
          const y1 = centerY + Math.sin(x * frequency + wavePhase) * amplitude;
          const y2 = centerY - Math.sin(x * frequency + wavePhase) * amplitude;

          // Draw vertical base-pair connection rungs
          ctx.beginPath();
          ctx.moveTo(x, y1);
          ctx.lineTo(x, y2);
          ctx.strokeStyle = connectionColor;
          ctx.stroke();

          // Draw base-pair nodes
          ctx.beginPath();
          ctx.arc(x, y1, 2.5 - h * 0.5, 0, Math.PI * 2);
          ctx.fillStyle = color1;
          ctx.fill();

          ctx.beginPath();
          ctx.arc(x, y2, 2.5 - h * 0.5, 0, Math.PI * 2);
          ctx.fillStyle = color2;
          ctx.fill();
        }
      }

      // 3. Draw drifting organic molecular particles & networks
      particles.forEach((p, idx) => {
        p.x += p.vx;
        p.y += p.vy;

        // Wrap screen bounds elegantly
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;
        if (p.y < -10) p.y = height + 10;
        if (p.y > height + 10) p.y = -10;

        // Breathing particle radius glow
        p.pulsePhase += p.pulseSpeed;
        const radiusGlow = p.radius * (1.0 + Math.sin(p.pulsePhase) * 0.22);

        ctx.beginPath();
        ctx.arc(p.x, p.y, radiusGlow, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();

        // Connect close lines with organic gradient style
        for (let j = idx + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dx = p.x - p2.x;
          const dy = p.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 160) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = `rgba(255, 255, 255, ${0.035 * (1 - dist / 160)})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      });

      phase += 0.004;
      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const handleCopyEmail = () => {
    navigator.clipboard.writeText('arghyag545@gmail.com');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#07090c] text-slate-200 flex flex-col relative overflow-x-hidden select-none font-sans scroll-smooth">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 pointer-events-none" />

      {/* Decorative Atmospheric Glow Blobs */}
      <div className="absolute top-[-10%] left-[10%] w-[800px] h-[800px] rounded-full bg-indigo-500/5 blur-[180px] pointer-events-none z-0" />
      <div className="absolute bottom-[-15%] right-[10%] w-[800px] h-[800px] rounded-full bg-emerald-500/5 blur-[180px] pointer-events-none z-0" />
      <div className="absolute top-[40%] right-[15%] w-[700px] h-[700px] rounded-full bg-cyan-500/5 blur-[160px] pointer-events-none z-0" />

      {/* ── STICKY NAVBAR ──────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 w-full bg-[#07090c]/85 backdrop-blur-xl border-b border-white/5 transition-all">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-8 xl:gap-12 shrink-0">
            <div className="flex items-center gap-3.5 cursor-pointer shrink-0" onClick={() => navigate('/')}>
              <div className="bg-brand/10 p-2.5 rounded-xl text-brand border border-brand/20 shadow-[0_0_15px_rgba(99,102,241,0.25)] hover:scale-105 transition-all">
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
                  <path d="M4.5 8.5c0 0 4-5 7.5-5s7.5 5 7.5 5" stroke="url(#landingLogoGrad1)" strokeWidth="2.5" />
                  <path d="M4.5 15.5c0 0 4 5 7.5 5s7.5-5 7.5-5" stroke="url(#landingLogoGrad2)" strokeWidth="2.5" />
                  <line x1="7.5" y1="6" x2="7.5" y2="18" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1" strokeDasharray="1.5 1.5" />
                  <line x1="12" y1="3.5" x2="12" y2="20.5" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.5" />
                  <line x1="16.5" y1="6" x2="16.5" y2="18" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1" strokeDasharray="1.5 1.5" />
                  <circle cx="12" cy="3.5" r="2" fill="#10b981" stroke="currentColor" strokeWidth="0.75" />
                  <circle cx="12" cy="20.5" r="2" fill="#f43f5e" stroke="currentColor" strokeWidth="0.75" />
                  <circle cx="7.5" cy="12" r="1.5" fill="#6366f1" stroke="currentColor" strokeWidth="0.5" />
                  <circle cx="16.5" cy="12" r="1.5" fill="#06b6d4" stroke="currentColor" strokeWidth="0.5" />
                  <defs>
                    <linearGradient id="landingLogoGrad1" x1="4.5" y1="3.5" x2="19.5" y2="8.5">
                      <stop offset="0%" stopColor="#6366f1" />
                      <stop offset="100%" stopColor="#10b981" />
                    </linearGradient>
                    <linearGradient id="landingLogoGrad2" x1="4.5" y1="20.5" x2="19.5" y2="15.5">
                      <stop offset="0%" stopColor="#f43f5e" />
                      <stop offset="100%" stopColor="#6366f1" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
              <span className="font-extrabold tracking-tight text-xl text-white whitespace-nowrap">
                Pharmix<span className="text-slate-500 font-normal">.Analyzer</span>
              </span>
            </div>

            {/* Nav Anchors */}
            <nav className="hidden lg:flex items-center gap-5 xl:gap-8 text-[11px] xl:text-xs font-black uppercase tracking-wider xl:tracking-widest text-slate-400 shrink-0">
              <a href="#features" className="hover:text-white transition-colors whitespace-nowrap">Features</a>
              <a href="#onboarding" className="hover:text-white transition-colors whitespace-nowrap">Onboarding Guide</a>
              <a href="#workflow" className="hover:text-white transition-colors whitespace-nowrap">Integrated Workflow</a>
              <a href="#demo" className="hover:text-white transition-colors whitespace-nowrap">Interactive Demo</a>
              <a href="#creator" className="hover:text-white transition-colors whitespace-nowrap">Contact Hub</a>
            </nav>
          </div>

          <button
            onClick={() => navigate('/dashboard')}
            className="px-4 xl:px-6 py-2.5 xl:py-3 border border-brand/25 hover:border-brand/50 text-brand rounded-xl bg-brand/5 hover:bg-brand/12 transition-all text-[11px] xl:text-xs font-black uppercase tracking-wider xl:tracking-widest cursor-pointer shadow-[0_0_20px_rgba(99,102,241,0.12)] active:scale-[0.98] shrink-0 whitespace-nowrap"
          >
            Launch Workspace
          </button>
        </div>
      </header>

      {/* ── SECTION 1: HERO SECTION ────────────────────────────────────────────── */}
      <section className="relative z-10 w-full max-w-7xl mx-auto px-6 pt-24 pb-32 grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">
        
        {/* Hero Left Block (7/12) */}
        <div className="lg:col-span-7 space-y-10 text-left">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-3 px-5 py-2 rounded-full bg-brand/5 border border-brand/20 text-brand text-xs font-black uppercase tracking-widest"
          >
            <Terminal size={14} className="animate-pulse" />
            <span>Biomedical Intelligence Operating System v2.0</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-5xl sm:text-6xl lg:text-7.5xl font-black tracking-tight text-white leading-[1.08] uppercase"
          >
            Rigorous Systems <br />
            <span className="bg-gradient-to-r from-brand via-cyan-400 to-emerald-400 bg-clip-text text-transparent drop-shadow-[0_0_35px_rgba(99,102,241,0.25)] animate-pulse">
              Biology Analysis
            </span> <br />
            for Translational Discovery
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-slate-300 text-base sm:text-lg lg:text-xl max-w-2xl leading-relaxed font-semibold"
          >
            Unlock publication-grade computational workflows. Equip your research with exact Fisher p-values, Guney et al. expected PPI interactome proximity standard scores, Broad GSEA consensus connectivity maps, and causality polarity traces.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-wrap gap-5 pt-4"
          >
            <button
              onClick={() => navigate('/dashboard')}
              className="group px-8 py-5 rounded-xl bg-brand hover:bg-brand-light text-slate-900 text-xs font-black uppercase tracking-widest transition-all cursor-pointer shadow-lg shadow-brand/25 flex items-center gap-3.5"
            >
              Launch Workspace
              <ArrowRight size={16} className="group-hover:translate-x-1.5 transition-transform text-slate-900" />
            </button>
            
            <a
              href="#onboarding"
              className="px-8 py-5 border border-white/8 hover:border-white/20 rounded-xl bg-white/[0.02] hover:bg-white/6 transition-all text-xs font-black uppercase tracking-widest text-slate-200 flex items-center gap-2"
            >
              How to Use
            </a>
            
            <a
              href="#creator"
              className="px-8 py-5 text-slate-400 hover:text-slate-200 text-xs font-black uppercase tracking-widest transition-colors flex items-center gap-2"
            >
              Contact Lead Developer
            </a>
          </motion.div>
        </div>

        {/* Hero Right Animated SVG Subgraph (5/12) */}
        <div className="lg:col-span-5 flex items-center justify-center relative">
          <div className="absolute inset-0 bg-brand/5 rounded-full blur-[100px] pointer-events-none" />
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="w-full bg-slate-950/60 border border-white/5 p-8 rounded-3xl backdrop-blur-md shadow-2xl flex items-center justify-center relative"
          >
            <svg className="w-full h-full max-w-[420px]" viewBox="0 0 400 400" fill="none">
              <defs>
                <filter id="glow-cyan" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="6" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Pathway mesh links */}
              <motion.path 
                d="M 50,150 L 150,80 L 250,150 L 350,120" 
                stroke="#6366f1" 
                strokeWidth="2" 
                strokeOpacity="0.4"
                strokeDasharray="6, 6"
                animate={{ strokeDashoffset: [0, -30] }}
                transition={{ repeat: Infinity, duration: 8, ease: "linear" }}
              />
              <motion.path 
                d="M 50,150 L 120,250 L 250,150 L 320,280" 
                stroke="#10b981" 
                strokeWidth="2" 
                strokeOpacity="0.4"
                strokeDasharray="5, 5"
                animate={{ strokeDashoffset: [0, 30] }}
                transition={{ repeat: Infinity, duration: 6, ease: "linear" }}
              />
              <motion.path 
                d="M 150,80 L 250,150" 
                stroke="#06b6d4" 
                strokeWidth="3" 
                strokeOpacity="0.7"
                filter="url(#glow-cyan)"
              />

              {/* Node Circles */}
              {/* Drug */}
              <motion.circle cx="50" cy="150" r="14" fill="#3b82f6" stroke="#07090c" strokeWidth="2.5" whileHover={{ scale: 1.15 }} />
              <text x="50" y="180" fill="#cbd5e1" fontSize="9" fontWeight="black" textAnchor="middle">DRUG</text>

              {/* Targets */}
              <motion.circle cx="150" cy="80" r="10" fill="#8b5cf6" stroke="#07090c" strokeWidth="2" whileHover={{ scale: 1.15 }} />
              <text x="150" y="62" fill="#cbd5e1" fontSize="9" fontWeight="black" textAnchor="middle">PRKAA1 (TARGET)</text>

              <motion.circle cx="120" cy="250" r="10" fill="#8b5cf6" stroke="#07090c" strokeWidth="2" whileHover={{ scale: 1.15 }} />
              <text x="120" y="272" fill="#cbd5e1" fontSize="9" fontWeight="black" textAnchor="middle">SIRT1 (TARGET)</text>

              {/* Pathway */}
              <motion.circle cx="250" cy="150" r="12" fill="#ec4899" stroke="#07090c" strokeWidth="2.5" whileHover={{ scale: 1.15 }} />
              <text x="250" y="174" fill="#cbd5e1" fontSize="9" fontWeight="black" textAnchor="middle">AMPK PATHWAY</text>

              {/* Indication */}
              <motion.circle cx="350" cy="120" r="14" fill="#f59e0b" stroke="#07090c" strokeWidth="2.5" whileHover={{ scale: 1.15 }} />
              <text x="350" y="148" fill="#cbd5e1" fontSize="9" fontWeight="black" textAnchor="middle">ONCOLOGY</text>

              <motion.circle cx="320" cy="280" r="14" fill="#10b981" stroke="#07090c" strokeWidth="2.5" whileHover={{ scale: 1.15 }} />
              <text x="320" y="308" fill="#cbd5e1" fontSize="9" fontWeight="black" textAnchor="middle">DIABETES</text>

              {/* Flow particles */}
              <motion.circle 
                r="3.5" 
                fill="#06b6d4" 
                filter="url(#glow-cyan)"
                animate={{ 
                  cx: [50, 150, 250, 350], 
                  cy: [150, 80, 150, 120] 
                }}
                transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
              />
            </svg>
          </motion.div>
        </div>

      </section>

      {/* ── SECTION 2: SPECIFIC STEP-BY-STEP ONBOARDING GUIDE ──────────────────── */}
      <section id="onboarding" className="relative z-10 w-full bg-[#0b0d10]/50 border-y border-white/5 py-28 select-none">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <span className="bg-brand/10 text-brand px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest border border-brand/20">
            Interactive User Guide
          </span>
          <h2 className="text-4xl sm:text-5xl font-black text-white uppercase tracking-tight mt-6">
            How to Use Every Feature: Step-by-Step
          </h2>
          <p className="text-slate-400 text-base sm:text-lg mt-3 max-w-3xl mx-auto leading-relaxed">
            Follow this clear, visually rich onboarding guide to master every computational biochemistry workbench in Pharmix.Analyzer.
          </p>

          {/* Stepper Tabs */}
          <div className="flex flex-wrap justify-center gap-3 mt-14 max-w-5xl mx-auto">
            {[
              { num: 1, label: 'Target Search', short: 'Molecules' },
              { num: 2, label: 'Repurpose Scan', short: 'Hypergeometrics' },
              { num: 3, label: 'Transcriptomics Lab', short: 'Expression' },
              { num: 4, label: 'Semantic search', short: 'PubMed Vectors' },
              { num: 5, label: 'D3 Networks', short: 'Visuals' },
              { num: 6, label: 'Hypothesis Engine', short: 'Explainable' },
              { num: 7, label: 'Contradiction Scan', short: 'PubMed Audit' },
              { num: 8, label: 'Workspaces', short: 'Curation' },
              { num: 9, label: 'Export Center', short: 'Nature Exports' }
            ].map((step) => (
              <button
                key={step.num}
                onClick={() => setActiveStep(step.num)}
                className={`px-5 py-3.5 rounded-2xl cursor-pointer transition-all text-xs sm:text-sm font-black uppercase tracking-wider border ${
                  activeStep === step.num
                    ? 'bg-brand text-slate-900 border-brand shadow-lg shadow-brand/20'
                    : 'bg-white/2 border-white/5 text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                {step.num}. {step.label}
              </button>
            ))}
          </div>

          {/* Active Step Panel Display */}
          <div className="mt-10 bg-slate-950/70 border border-white/5 p-10 rounded-3xl max-w-5xl mx-auto text-left shadow-2xl relative min-h-[420px] flex flex-col justify-between overflow-hidden">
            <div className="absolute top-0 right-0 w-[200px] h-[200px] bg-brand/5 rounded-full blur-[90px] pointer-events-none" />
            
            <AnimatePresence mode="wait">
              {activeStep === 1 && (
                <motion.div
                  key="step-1"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="w-10 h-10 rounded-full bg-brand/10 text-brand border border-brand/20 flex items-center justify-center text-base font-black">01</span>
                    <h3 className="text-xl sm:text-2xl font-black text-white uppercase tracking-wider">Molecular Search & Normalization</h3>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-base text-slate-300 leading-relaxed font-semibold">
                    <div className="space-y-4">
                      <p className="text-slate-300">
                        Start in the **Drug Analyzer** tab. Enter a chemical compound name (e.g., `Metformin` or `Aspirin`) and a targeted indication name.
                      </p>
                      <ul className="space-y-2.5 text-xs sm:text-sm font-bold text-slate-400 uppercase tracking-wide">
                        <li className="flex items-center gap-2.5"><span className="text-brand">✔</span> Harmonizes aliases against global database registries.</li>
                        <li className="flex items-center gap-2.5"><span className="text-brand">✔</span> Maps absolute drug-target receptor alignments.</li>
                      </ul>
                    </div>
                    <div className="bg-[#0b0d10] p-6 rounded-2xl border border-white/5 flex flex-col justify-between">
                      <span className="text-xs text-slate-500 font-extrabold uppercase tracking-wider">Molecular Resolution Telemetry</span>
                      <p className="text-sm text-slate-300 mt-3 font-mono leading-relaxed bg-white/2 p-4 rounded-xl border border-white/5">
                        <span className="text-slate-500">Compound Input:</span> Metformin <br />
                        <span className="text-brand">Resolved Identifier:</span> ChEMBL-ID: CHEMBL1431 <br />
                        <span className="text-slate-500">Target Receptor:</span> PRKAA1 (AMPK Subunit) resolved.
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeStep === 2 && (
                <motion.div
                  key="step-2"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="w-10 h-10 rounded-full bg-brand/10 text-brand border border-brand/20 flex items-center justify-center text-base font-black">02</span>
                    <h3 className="text-xl sm:text-2xl font-black text-white uppercase tracking-wider">Hypergeometric Pathway Proximity Scan</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-base text-slate-300 leading-relaxed font-semibold">
                    <div className="space-y-4">
                      <p className="text-slate-300">
                        Launch the **Repurpose Explorer** to compute strict mathematical significance scores:
                      </p>
                      <ul className="space-y-2 text-xs sm:text-sm text-slate-400 font-medium">
                        <li className="flex gap-2"><strong className="text-white shrink-0">• Fisher Exact Test p-value:</strong> Evaluates target-pathway overlaps against the whole human genome.</li>
                        <li className="flex gap-2"><strong className="text-white shrink-0">• Guney et al. Network Distance:</strong> Maps target-disease shortest paths.</li>
                        <li className="flex gap-2"><strong className="text-white shrink-0">• MCI Index:</strong> Confirms drug-disease direction reversals.</li>
                      </ul>
                    </div>
                    <div className="bg-[#0b0d10] p-6 rounded-2xl border border-white/5 font-mono text-xs sm:text-sm text-slate-300 space-y-3.5">
                      <div className="flex justify-between border-b border-white/5 pb-2 text-slate-500 font-black text-[10px] uppercase tracking-wider">
                        <span>Metric Description</span>
                        <span>Value</span>
                      </div>
                      <div className="flex justify-between"><span>Fisher Exact p-value</span><span className="text-brand font-black">p = 1.20 × 10⁻⁴</span></div>
                      <div className="flex justify-between"><span>Guney Proximity Z-score</span><span className="text-cyan-400 font-black">Z = -2.14 (p = 0.016)</span></div>
                      <div className="flex justify-between"><span>Consistency Index (MCI)</span><span className="text-emerald-400 font-black">86.7% Align</span></div>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeStep === 3 && (
                <motion.div
                  key="step-3"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="w-10 h-10 rounded-full bg-brand/10 text-brand border border-brand/20 flex items-center justify-center text-base font-black">03</span>
                    <h3 className="text-xl sm:text-2xl font-black text-white uppercase tracking-wider">Transcriptomic Expression Reversal Lab</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-base text-slate-300 leading-relaxed font-semibold">
                    <div className="space-y-4">
                      <p className="text-slate-300">
                        In the **Transcriptomics Lab**, cross-reference disease differential expression signatures (GEO datasets) with chemical pertubations (LINCS L1000).
                      </p>
                      <ul className="space-y-2.5 text-xs sm:text-sm font-bold text-slate-400 uppercase tracking-wide">
                        <li className="flex items-center gap-2.5"><span className="text-brand">✔</span> GSEA Kolmogorov-Smirnov algorithms partition up/down genes.</li>
                        <li className="flex items-center gap-2.5"><span className="text-brand">✔</span> Benjamini-Hochberg False Discovery Rate controls multi-testing errors.</li>
                      </ul>
                    </div>
                    <div className="bg-[#0b0d10] p-6 rounded-2xl border border-white/5 flex flex-col justify-center">
                      <div className="h-3 w-full bg-slate-900 rounded-full overflow-hidden mb-3">
                        <div className="h-full bg-emerald-400 rounded-full" style={{ width: '81%' }} />
                      </div>
                      <div className="flex justify-between text-xs text-slate-500 font-extrabold uppercase tracking-wider">
                        <span>Consensus Reversal Score</span>
                        <span className="text-emerald-400 font-black text-sm">81.0% (BH FDR: 4.8%)</span>
                      </div>
                      <p className="text-xs text-slate-400 mt-3 font-mono italic">
                        Highly consistent reversal patterns observed across MTOR, AKT1, and PIK3CA checkpoints.
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeStep === 4 && (
                <motion.div
                  key="step-4"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="w-10 h-10 rounded-full bg-brand/10 text-brand border border-brand/20 flex items-center justify-center text-base font-black">04</span>
                    <h3 className="text-xl sm:text-2xl font-black text-white uppercase tracking-wider">Semantic Vector Explorer</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-base text-slate-300 leading-relaxed font-semibold">
                    <div className="space-y-4">
                      <p className="text-slate-300">
                        Examine literature associations inside the **Semantic Search** tab. Type search concepts or abstracts to perform AI-based vector lookups.
                      </p>
                      <ul className="space-y-2 text-xs sm:text-sm text-slate-400 font-medium">
                        <li>• Deploys high-fidelity sentence transformer vector embeddings.</li>
                        <li>• Unveils indirect relationships before they are explicitly documented.</li>
                        <li>• Fetches PubMed references complete with publication details.</li>
                      </ul>
                    </div>
                    <div className="bg-[#0b0d10] p-6 rounded-2xl border border-white/5 space-y-3 font-mono text-xs sm:text-sm text-slate-300">
                      <div className="text-xs text-slate-500 font-extrabold uppercase">Semantic Close concepts</div>
                      <div className="flex justify-between"><span>1. Insulin Resistance Regulation</span><span className="text-brand font-black">94.8% Similarity</span></div>
                      <div className="flex justify-between"><span>2. Mitochondrial Respiration Control</span><span className="text-cyan-400 font-black">89.2% Similarity</span></div>
                      <div className="flex justify-between"><span>3. Gluconeogenesis Interruption</span><span className="text-emerald-400 font-black">87.5% Similarity</span></div>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeStep === 5 && (
                <motion.div
                  key="step-5"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="w-10 h-10 rounded-full bg-brand/10 text-brand border border-brand/20 flex items-center justify-center text-base font-black">05</span>
                    <h3 className="text-xl sm:text-2xl font-black text-white uppercase tracking-wider">Dynamic D3 Force-Directed Canvas</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-base text-slate-300 leading-relaxed font-semibold">
                    <div className="space-y-4">
                      <p className="text-slate-300">
                        Visualize compound binding cascades inside the **Graph Explorer** tab. Interact with nodes representing drugs, receptors, and signaling paths.
                      </p>
                      <ul className="space-y-2 text-xs sm:text-sm text-slate-400 font-medium">
                        <li>• Physics-based layout engine coordinates fluid zoom-ins and drag responses.</li>
                        <li>• Auto-scaling labels prevent overlapping text collisions on deep zoom.</li>
                        <li>• Downlaod vector diagrams instantly for publication inserts.</li>
                      </ul>
                    </div>
                    <div className="bg-[#0b0d10] border border-white/5 rounded-2xl p-6 flex flex-col justify-center items-center font-mono text-xs text-slate-500 text-center animate-pulse min-h-[140px]">
                      <Network size={28} className="text-slate-500 mb-2 animate-bounce" />
                      <span>Interactive D3 Force Network Active</span>
                      <span className="text-[10px] text-slate-600 uppercase mt-1">48 Nodes • 112 Active Pathway Links</span>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeStep === 6 && (
                <motion.div
                  key="step-6"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="w-10 h-10 rounded-full bg-brand/10 text-brand border border-brand/20 flex items-center justify-center text-base font-black">06</span>
                    <h3 className="text-xl sm:text-2xl font-black text-white uppercase tracking-wider">Explainable AI Hypothesis & Polarity Check</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-base text-slate-300 leading-relaxed font-semibold">
                    <div className="space-y-4">
                      <p className="text-slate-300">
                        Synthesize a unified proof portfolio in the **Hypothesis Engine**. Audit the direct causal polarity path to confirm therapeutic consistency.
                      </p>
                      <ul className="space-y-2.5 text-xs sm:text-sm font-bold text-slate-400 uppercase tracking-wide">
                        <li className="flex items-center gap-2.5"><span className="text-brand">✔</span> Verifies mathematical sign consistency: Drug → Target → Pathway.</li>
                        <li className="flex items-center gap-2.5"><span className="text-brand">✔</span> Renders LaTeX block equations directly in visual cards.</li>
                      </ul>
                    </div>
                    <div className="bg-[#0b0d10] p-6 rounded-2xl border border-white/5 space-y-3 font-mono text-xs sm:text-sm text-slate-300 flex flex-col justify-between">
                      <div className="text-[10px] bg-brand/15 text-brand border border-brand/25 px-2.5 py-1 rounded font-black w-fit uppercase">Causal Audit Verdict</div>
                      <p className="leading-relaxed bg-white/2 p-3.5 rounded-xl border border-white/5 font-mono text-slate-400">
                        {"$$\\text{Path Sign} = (-1) \\times (+1) \\times (+1) = -1$$"}
                        Polarity: ✅ Therapeutically Consistent.
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeStep === 7 && (
                <motion.div
                  key="step-7"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="w-10 h-10 rounded-full bg-brand/10 text-brand border border-brand/20 flex items-center justify-center text-base font-black">07</span>
                    <h3 className="text-xl sm:text-2xl font-black text-white uppercase tracking-wider">Safety Contradiction Monitor</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-base text-slate-300 leading-relaxed font-semibold">
                    <div className="space-y-4">
                      <p className="text-slate-300">
                        Prevent AI hallucinations by scanning the **PubMed Literature Contradiction Detector** before compiling your findings.
                      </p>
                      <ul className="space-y-2 text-xs sm:text-sm text-slate-400 font-medium">
                        <li>• Flags conflicting research findings in clinical trials.</li>
                        <li>• Computes a Disagreement Index based on publication quality.</li>
                        <li>• Ensures absolute accountability before publishing translational papers.</li>
                      </ul>
                    </div>
                    <div className="bg-[#0b0d10] p-6 rounded-2xl border border-white/5 space-y-3">
                      <div className="flex items-center gap-2 text-rose-400 text-xs sm:text-sm font-black uppercase">
                        <AlertTriangle size={16} />
                        <span>Contradiction Warning Triggered</span>
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed italic">
                        &ldquo;Study A reports Metformin stimulates cell cascade X, while Study B asserts direct inhibition of cascade X.&rdquo;
                      </p>
                      <div className="text-[10px] text-slate-500 font-mono">Disagreement Index: 0.74 (Significant)</div>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeStep === 8 && (
                <motion.div
                  key="step-8"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="w-10 h-10 rounded-full bg-brand/10 text-brand border border-brand/20 flex items-center justify-center text-base font-black">08</span>
                    <h3 className="text-xl sm:text-2xl font-black text-white uppercase tracking-wider">Research Workspaces</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-base text-slate-300 leading-relaxed font-semibold">
                    <div className="space-y-4">
                      <p className="text-slate-300">
                        Organize folders, catalog target genes, save repurposing profiles, and index citations inside the **Research Workspaces** tab.
                      </p>
                      <ul className="space-y-2.5 text-xs sm:text-sm font-bold text-slate-400 uppercase tracking-wide">
                        <li className="flex items-center gap-2.5"><span className="text-brand">✔</span> Create customizable sandboxed clinical study files.</li>
                        <li className="flex items-center gap-2.5"><span className="text-brand">✔</span> Persistent bookmark catalog saves metrics and graph files.</li>
                      </ul>
                    </div>
                    <div className="bg-[#0b0d10] p-6 rounded-2xl border border-white/5 space-y-3 font-mono text-xs sm:text-sm text-slate-300">
                      <div className="text-xs text-slate-500 font-extrabold uppercase">Persistent Research Folders</div>
                      <div className="p-3 bg-white/2 border border-white/5 rounded-lg flex items-center justify-between">
                        <span className="font-semibold text-slate-200">📁 Metformin_Oncology_Study</span>
                        <span className="text-[10px] text-brand uppercase font-black">3 Saved Bookmarks</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeStep === 9 && (
                <motion.div
                  key="step-9"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="w-10 h-10 rounded-full bg-brand/10 text-brand border border-brand/20 flex items-center justify-center text-base font-black">09</span>
                    <h3 className="text-xl sm:text-2xl font-black text-white uppercase tracking-wider">Export & Citation Center</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-base text-slate-300 leading-relaxed font-semibold">
                    <div className="space-y-4">
                      <p className="text-slate-300">
                        Export everything inside the **Export Center**. Output complete dossiers in Nature-style visual layouts or raw citation vectors.
                      </p>
                      <ul className="space-y-2 text-xs sm:text-sm text-slate-400 font-medium">
                        <li>• Downloads print-ready PDFs containing all metric dials.</li>
                        <li>• Compiles RIS citation maps for instant Mendeley import.</li>
                        <li>• Copy BibTeX snippets for LaTeX compilation in seconds.</li>
                      </ul>
                    </div>
                    <div className="bg-[#0b0d10] p-6 rounded-2xl border border-white/5 flex flex-col justify-between">
                      <span className="text-xs text-slate-500 font-extrabold uppercase tracking-wider">Dossier File compiler</span>
                      <div className="flex flex-wrap gap-2.5 mt-4">
                        <button className="bg-brand text-slate-900 px-4 py-2.5 rounded-lg text-xs font-black uppercase cursor-pointer flex items-center gap-1.5 shadow-md">
                          <FileText size={13} />
                          Nature PDF
                        </button>
                        <button className="bg-white/5 border border-white/8 text-slate-300 px-4 py-2.5 rounded-lg text-xs font-black uppercase cursor-pointer hover:bg-white/10 flex items-center gap-1.5">
                          <FileCode size={13} />
                          BibTeX Link
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-8 pt-6 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4 select-none">
              <span className="text-xs sm:text-sm text-slate-500 font-medium">Ready to explore these panels? Enter the workspace dashboard instantly using the action menu.</span>
              <button 
                onClick={() => navigate('/dashboard')}
                className="text-brand text-xs sm:text-sm font-black uppercase tracking-wider flex items-center gap-1 group hover:translate-x-0.5 transition-transform cursor-pointer shrink-0"
              >
                Go to Workspace
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 3: BIOINFORMATICS SAAS CAPABILITIES ────────────────────────── */}
      <section id="features" className="relative z-10 w-full max-w-7xl mx-auto px-6 py-28 select-none">
        <div className="text-center pb-20">
          <span className="bg-brand/10 text-brand px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest border border-brand/20">
            SaaS Platform Ecosystem
          </span>
          <h2 className="text-4xl sm:text-5xl font-black text-white uppercase tracking-tight mt-6">
            Advanced Bioinformatics SaaS Features
          </h2>
          <p className="text-slate-400 text-base sm:text-lg mt-3 max-w-3xl mx-auto leading-relaxed">
            Harness professional systems pharmacology features designed specifically for rapid translational discovery and peer-reviewed publishing.
          </p>
        </div>

        {/* Feature Cards with Larger Font Sizes */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            {
              icon: Sliders,
              color: 'text-brand bg-brand/5 border-brand/10',
              title: 'Drug Mechanism Analyzer',
              explain: 'Examines absolute drug binding paths, protein target profiles, and downstream cell cascade connections in seconds.',
              output: 'Mapping: Drug ➜ Target ➜ Pathway ➜ Indication.',
              benefit: 'Uncovers upstream target mechanism footprints.'
            },
            {
              icon: Award,
              color: 'text-cyan-400 bg-cyan-400/5 border-cyan-400/10',
              title: 'Repurpose Explorer',
              explain: 'Multi-factor composite scoring integrating exact Fisher exact tests, expected interactome Z-scores, and MCI direction index.',
              output: 'Complete metrics dials grid and statistical score overlays.',
              benefit: 'Standardizes hit validation benchmarks.'
            },
            {
              icon: Layers,
              color: 'text-emerald-400 bg-emerald-400/5 border-emerald-400/10',
              title: 'Transcriptomics Lab',
              explain: 'Cross-reference LINCS L1000 drug signatures and GEO disease datasets using Kolmogorov-Smirnov algorithms.',
              output: 'Up/Down gene counts, reversal indexes, and BH FDR weights.',
              benefit: 'Accelerates transcriptome expression reverse screening.'
            },
            {
              icon: Compass,
              color: 'text-amber-400 bg-amber-400/5 border-amber-400/10',
              title: 'Semantic Vector Search',
              explain: 'Deploys AI sentence transformer embedding spaces to discover latent literature concepts across abstract registries.',
              output: 'Closeness concept rankings and PubMed provenance lists.',
              benefit: 'Identifies latent connections before they are published.'
            },
            {
              icon: ShieldAlert,
              color: 'text-rose-400 bg-rose-400/5 border-rose-400/10',
              title: 'Explainable AI Engine',
              explain: 'Traces signed path consistency to prevent AI hallucinations, highlighting literature contradiction indices.',
              output: 'Contradiction alert logs and safety warnings.',
              benefit: 'Ensures absolute transparency over evidence pipelines.'
            },
            {
              icon: GitBranch,
              color: 'text-purple-400 bg-purple-400/5 border-purple-400/10',
              title: 'Interactive D3 Network',
              explain: 'Physics-driven interactive subgraphs tracing target connectivity with node collision guards and SVG downloads.',
              output: 'Dynamic filters, search tags, zoom, and drag options.',
              benefit: 'Engaging tracking of target network flows.'
            },
            {
              icon: Bookmark,
              color: 'text-indigo-400 bg-indigo-400/5 border-indigo-400/10',
              title: 'Research Workspaces',
              explain: 'Saves drug-disease scans, indexes literature citations, and organizes clinical project folders for team collaborations.',
              output: 'Entity bookmarks catalog and persistence folders.',
              benefit: 'Centralized catalog management structure.'
            },
            {
              icon: FileCode,
              color: 'text-pink-400 bg-pink-400/5 border-pink-400/10',
              title: 'Export & Publication Center',
              explain: 'Outputs publication-ready files including Nature-style dossier cards, RIS, and BibTeX citation vectors.',
              output: 'RIS/BibTeX dataset exports and SVG graphics.',
              benefit: 'Speeds up manuscript writing from days to minutes.'
            }
          ].map((f, idx) => {
            const Icon = f.icon;
            return (
              <div 
                key={idx} 
                className="bg-slate-950/60 border border-white/5 p-8 rounded-2xl hover:border-brand/40 transition-all flex flex-col justify-between group shadow-xl hover:-translate-y-1 duration-300"
              >
                <div>
                  <div className={`p-4 rounded-xl border w-fit ${f.color} mb-6 group-hover:scale-105 transition-transform`}>
                    <Icon size={22} />
                  </div>
                  <h3 className="text-lg sm:text-xl font-black text-slate-100 uppercase tracking-wider mb-4 group-hover:text-brand transition-colors">
                    {f.title}
                  </h3>
                  <p className="text-sm sm:text-base text-slate-400 leading-relaxed font-semibold">
                    {f.explain}
                  </p>
                </div>

                <div className="mt-8 pt-6 border-t border-white/5 space-y-3.5 text-xs uppercase font-extrabold tracking-wider">
                  <div className="flex justify-between items-center gap-2 text-slate-500">
                    <span className="shrink-0">Expected Output:</span>
                    <span className="text-slate-300 font-bold truncate max-w-[170px]">{f.output}</span>
                  </div>
                  <div className="flex justify-between items-center gap-2 text-slate-500">
                    <span className="shrink-0">Research Benefit:</span>
                    <span className="text-brand font-bold truncate max-w-[170px]">{f.benefit}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── SECTION 4: 7-STEP WORKFLOW ─────────────────────────────────────────── */}
      <section id="workflow" className="relative z-10 w-full bg-[#0b0d10]/40 border-y border-white/5 py-28 select-none">
        <div className="max-w-7xl mx-auto px-6">
          
          <div className="text-center pb-20">
            <span className="bg-brand/10 text-brand px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest border border-brand/20">
              Interactive Workflow
            </span>
            <h2 className="text-4xl sm:text-5xl font-black text-white uppercase tracking-tight mt-6">
              Integrated Systems Pharmacology Workflow
            </h2>
            <p className="text-slate-400 text-base sm:text-lg mt-3 max-w-2xl mx-auto leading-relaxed">
              Accelerate downstream translation pipelines from compounds to validated evidence dossiers in 7 clear steps.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-6 max-w-7xl mx-auto relative">
            {[
              { step: '01', title: 'Query Composer', desc: 'Input candidate drugs and parameters.' },
              { step: '02', title: 'Target Check', desc: 'Trace physical ligand binding connections.' },
              { step: '03', title: 'Reversal Score', desc: 'Partition and map expression signatures.' },
              { step: '04', title: 'Semantic Mining', desc: 'Discover hidden PubMed abstract concepts.' },
              { step: '05', title: 'Composite Metrics', desc: 'Verify Fisher p-values and Guney Z-scores.' },
              { step: '06', title: 'Causality Polarities', desc: 'Audit signed pathways therapeutic consistency.' },
              { step: '07', title: 'Dossier Export', desc: 'Download RIS, BibTeX, and PDF portfolios.' }
            ].map((w, idx) => (
              <div key={w.step} className="bg-slate-950/85 border border-white/5 p-6 rounded-2xl flex flex-col justify-between hover:border-brand/30 transition-all shadow-md">
                <div className="text-slate-600 text-3xl font-black">{w.step}</div>
                <div className="mt-8">
                  <h4 className="text-sm font-black text-slate-200 uppercase tracking-wider">{w.title}</h4>
                  <p className="text-xs sm:text-sm text-slate-400 font-semibold mt-2.5 leading-relaxed">{w.desc}</p>
                </div>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* ── SECTION 5: WHY THIS PLATFORM IS DIFFERENT ──────────────────────────── */}
      <section id="difference" className="relative z-10 w-full max-w-7xl mx-auto px-6 py-28 select-none">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">
          
          {/* Left info (5/12) */}
          <div className="lg:col-span-5 space-y-8 text-left">
            <span className="bg-brand/10 text-brand px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest border border-brand/20">
              Unification Layer
            </span>
            <h2 className="text-4xl sm:text-5xl font-black text-white uppercase tracking-tight leading-tight">
              One Unified Workspace. <br />
              Zero Fragmentation.
            </h2>
            <p className="text-slate-300 text-base sm:text-lg leading-relaxed font-semibold">
              Most bioinformatics tools only solve a single layer (e.g., target maps, PubMed indices, or signature databases). Pharmix.Analyzer bridges the gap to synchronize molecules, signaling pathways, literature, transcriptomics, indications, and final hypothesis dossiers in one cohesive environment.
            </p>
            <div className="bg-[#0b0d10]/40 border border-white/5 p-6 rounded-2xl text-sm font-semibold text-slate-300 leading-relaxed flex items-center gap-4">
              <Activity className="text-brand shrink-0" size={22} />
              <span>Reduces time-to-hypothesis validation from weeks of manual literature curation to minutes.</span>
            </div>
          </div>

          {/* Right Comparison Grid (7/12) */}
          <div className="lg:col-span-7 bg-slate-950/70 border border-white/5 rounded-3xl p-10 shadow-2xl relative overflow-hidden text-left">
            <div className="absolute top-0 right-0 w-[200px] h-[200px] bg-brand/5 rounded-full blur-[80px]" />
            <h3 className="text-sm font-black text-slate-200 uppercase mb-6 tracking-wider">Standard Pipeline Comparison</h3>
            
            <div className="space-y-5">
              {[
                { label: 'Multi-factor Scoring Grid', ours: true, standard: 'Separate spreadsheets' },
                { label: 'Neo4j Signal Propagation Graph', ours: true, standard: 'Static PDF diagrams' },
                { label: 'LINCS Consensus Reversal', ours: true, standard: 'Manual R script parsing' },
                { label: 'Active PubMed Contradiction Layers', ours: true, standard: 'Manual abstract auditing' },
                { label: 'BibTeX/RIS Citations Dossier Export', ours: true, standard: 'Slow copy-paste lists' }
              ].map((c, idx) => (
                <div key={idx} className="flex items-center justify-between border-b border-white/5 pb-4.5 text-sm">
                  <span className="font-extrabold text-slate-300 uppercase tracking-wide">{c.label}</span>
                  <div className="flex gap-4 items-center">
                    <span className="text-xs bg-slate-900 border border-white/5 text-slate-500 px-3.5 py-1 rounded-lg font-black uppercase max-w-[160px] truncate">{c.standard}</span>
                    <span className="text-xs bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-3 py-1 rounded-lg font-black uppercase flex items-center gap-1 shrink-0">
                      <Check size={12} /> Integrated
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </section>

      {/* ── SECTION 6: INTERACTIVE DEMO SHOWCASE ───────────────────────────────── */}
      <section id="demo" className="relative z-10 w-full max-w-7xl mx-auto px-6 py-28 select-none">
        
        <div className="text-center pb-14">
          <span className="bg-brand/10 text-brand px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest border border-brand/20">
            Interactive Workspace Preview
          </span>
          <h2 className="text-4xl sm:text-5xl font-black text-white uppercase tracking-tight mt-6">
            Interactive Demo Showcase
          </h2>
          <p className="text-slate-400 text-base sm:text-lg mt-3 max-w-2xl mx-auto leading-relaxed">
            Click through different workspaces to preview live calculations and visual features.
          </p>
        </div>

        {/* Demo Switcher buttons */}
        <div className="flex flex-wrap justify-center bg-[#0b0d10] p-1.5 border border-white/5 rounded-2xl max-w-3xl mx-auto mb-12 text-xs sm:text-sm font-black uppercase tracking-widest">
          {[
            { id: 'repurpose', label: 'Repurpose Explorer' },
            { id: 'transcript', label: 'Transcriptomics Lab' },
            { id: 'graph', label: 'Neo4j D3 Canvas' },
            { id: 'hypothesis', label: 'Hypothesis Engine' }
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveDemo(t.id as any)}
              className={`flex-1 py-4 px-6 rounded-xl cursor-pointer transition-all text-center ${
                activeDemo === t.id 
                  ? 'bg-brand/15 text-brand border border-brand/25 shadow-md' 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Demo mockup window */}
        <div className="bg-slate-950/80 border border-white/5 rounded-3xl p-10 shadow-2xl relative min-h-[420px] flex flex-col justify-between max-w-5xl mx-auto text-left">
          <div className="absolute top-0 right-0 w-[200px] h-[200px] bg-brand/5 rounded-full blur-[100px] pointer-events-none" />
          
          <AnimatePresence mode="wait">
            
            {activeDemo === 'repurpose' && (
              <motion.div
                key="repurpose-demo"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between border-b border-white/5 pb-4">
                  <span className="text-sm text-brand font-black uppercase tracking-widest">Workspace A: Candidate Repurposing</span>
                  <span className="text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1 rounded-lg font-bold">COMPLETED</span>
                </div>
                <h4 className="text-xl sm:text-2xl font-black text-white tracking-tight">METFORMIN ──&gt; TYPE 2 DIABETES MELLITUS</h4>
                
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-6 pt-3">
                  {[
                    { label: 'Fisher Overlap p-value', val: '1.20 × 10⁻⁴', color: 'text-brand' },
                    { label: 'Guney PPI Proximity Z-score', val: 'Z = -2.14', color: 'text-purple-400' },
                    { label: 'Consensus Reversal Score', val: '81.0%', color: 'text-emerald-400' },
                    { label: 'MCI Consistency Index', val: '86.7%', color: 'text-cyan-400' }
                  ].map((stat, idx) => (
                    <div key={idx} className="bg-[#0b0d10] border border-white/5 p-5 rounded-2xl hover:border-white/10 transition-colors">
                      <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-2">{stat.label}</span>
                      <span className={`text-2xl sm:text-3xl font-black ${stat.color} block`}>{stat.val}</span>
                    </div>
                  ))}
                </div>
                <p className="text-sm sm:text-base text-slate-400 leading-relaxed font-semibold">
                  Multi-factor scores indicate significant path overlaps inside the KEGG AMPK signaling cascade, backed by expected PPI shortest network path standard scores and high direction-reversal transcriptomic consensus.
                </p>
              </motion.div>
            )}

            {activeDemo === 'transcript' && (
              <motion.div
                key="transcript-demo"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between border-b border-white/5 pb-4">
                  <span className="text-sm text-emerald-400 font-black uppercase tracking-widest">Workspace B: Expression Reversal Matrix</span>
                  <span className="text-xs bg-slate-900 border border-white/5 px-3 py-1 rounded-lg text-slate-400 font-bold">LINCS L1000 DATASET</span>
                </div>
                <h4 className="text-xl sm:text-2xl font-black text-white tracking-tight">Consensus Signature Reversal Score</h4>

                <div className="space-y-3.5">
                  <div className="flex items-center justify-between text-xs sm:text-sm text-slate-400 font-bold uppercase">
                    <span>Disease Signature Overlap (Z-Score reversal)</span>
                    <span className="text-emerald-400 font-black text-base">81.0% Reversal Index (BH FDR: 4.8%)</span>
                  </div>
                  <div className="w-full h-3 bg-slate-900 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-400 rounded-full animate-pulse" style={{ width: '81%' }} />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm pt-3">
                  <div className="bg-[#0b0d10] border border-white/5 p-6 rounded-2xl">
                    <span className="text-xs text-emerald-400 font-bold uppercase tracking-wider block mb-2">Top Reverted Downregulated Genes</span>
                    <span className="font-mono text-slate-300 text-sm tracking-wide">TP53, STK11, PRKAA1, SIRT1</span>
                  </div>
                  <div className="bg-[#0b0d10] border border-white/5 p-6 rounded-2xl">
                    <span className="text-xs text-rose-400 font-bold uppercase tracking-wider block mb-2">Top Reverted Upregulated Genes</span>
                    <span className="font-mono text-slate-300 text-sm tracking-wide">MTOR, AKT1, PIK3CA, VEGFA</span>
                  </div>
                </div>
              </motion.div>
            )}

            {activeDemo === 'graph' && (
              <motion.div
                key="graph-demo"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between border-b border-white/5 pb-4">
                  <span className="text-sm text-purple-400 font-black uppercase tracking-widest">Workspace C: Force-Directed Subgraph</span>
                  <span className="text-xs bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-3 py-1 rounded-lg font-bold">D3 LAYER ACTIVE</span>
                </div>
                <h4 className="text-xl sm:text-2xl font-black text-white tracking-tight">Visual Signaling Cascade Mappings</h4>

                <div className="flex flex-wrap gap-2.5 text-xs font-black uppercase pt-1">
                  <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-3 py-1 rounded-lg">Compound: Metformin</span>
                  <span className="bg-purple-500/10 text-purple-400 border border-purple-500/20 px-3 py-1 rounded-lg">Targets: PRKAA1, SIRT1</span>
                  <span className="bg-pink-500/10 text-pink-400 border border-pink-500/20 px-3 py-1 rounded-lg">Pathways: AMPK Signaling</span>
                  <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-3 py-1 rounded-lg">Indication: Diabetes</span>
                </div>
                <div className="h-32 bg-[#0b0d10] border border-white/5 rounded-2xl flex items-center justify-center text-sm text-slate-500 font-bold uppercase select-none animate-pulse">
                  Rendering interactive physics-directed visualization nodes...
                </div>
              </motion.div>
            )}

            {activeDemo === 'hypothesis' && (
              <motion.div
                key="hypothesis-demo"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between border-b border-white/5 pb-4">
                  <span className="text-sm text-amber-400 font-black uppercase tracking-widest">Workspace D: Scientific Evidence Dossier</span>
                  <span className="text-xs bg-brand/10 text-brand border border-brand/20 px-3 py-1 rounded-lg font-bold">READY TO EXPORT</span>
                </div>
                <h4 className="text-xl sm:text-2xl font-black text-white tracking-tight">Mechanistic Target Hypothesis Summary</h4>
                
                <div className="bg-[#0b0d10] border border-white/5 p-6 rounded-2xl border-l-4 border-brand/40 text-sm sm:text-base leading-relaxed text-slate-300">
                  &ldquo;Dual-pathway target modulation suggests Metformin overrides colorectal tissue cell cycle checkpoints. This provides a robust pathway to arrest downstream targets, bypassing standard kinase inhibition resistance.&rdquo;
                </div>
                <div className="flex gap-4 text-xs font-black uppercase">
                  <button className="bg-brand text-slate-900 px-6 py-3.5 rounded-xl font-black cursor-pointer shadow-md shadow-brand/10 active:scale-[0.98] transition-all">Export Nature PDF</button>
                  <button className="border border-white/10 hover:bg-white/5 text-slate-300 px-6 py-3.5 rounded-xl cursor-pointer active:scale-[0.98] transition-all">BibTeX Citation</button>
                </div>
              </motion.div>
            )}

          </AnimatePresence>

          <div className="mt-8 pt-6 border-t border-white/5 flex items-center justify-between select-none">
            <span className="text-xs sm:text-sm text-slate-500">All demo dashboards reflect actual mathematical matrices built in locally.</span>
            <button 
              onClick={() => navigate('/dashboard')}
              className="text-brand text-xs sm:text-sm font-black uppercase tracking-wider flex items-center gap-1 group hover:translate-x-0.5 transition-transform cursor-pointer"
            >
              Enter Dashboard
              <ChevronRight size={14} />
            </button>
          </div>
        </div>

      </section>

      {/* ── SECTION 7: SYSTEMS BIOLOGY CREATOR & CONTACT HUB ────────────────────── */}
      <section id="creator" className="relative z-10 w-full bg-slate-950/65 border-t border-white/5 py-28 select-none">
        <div className="max-w-5xl mx-auto px-6 text-center space-y-8">
          <span className="bg-brand/10 text-brand px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest border border-brand/20">
            Systems Biology lead Developer
          </span>
          
          <h2 className="text-4xl sm:text-5xl font-black text-white uppercase tracking-tight">
            Systems Biology Creator & Contact Hub
          </h2>
          
          <p className="text-slate-400 text-base sm:text-lg max-w-3xl mx-auto leading-relaxed font-semibold">
            Have questions about the mathematical models, need custom database integrations, or looking to collaborate on computational biology pipelines? Connect with us directly.
          </p>

          <div className="bg-[#0b0d10]/80 border border-white/5 rounded-3xl p-10 max-w-2xl mx-auto text-left shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-[150px] h-[150px] bg-brand/5 rounded-full blur-[80px] pointer-events-none" />
            
            <div className="flex items-center gap-6 mb-8">
              <div className="w-16 h-16 rounded-2xl bg-brand/10 border border-brand/20 flex items-center justify-center text-brand flex-shrink-0">
                <User size={32} />
              </div>
              <div>
                <h4 className="text-xl font-black text-white uppercase">Arghya Ghosh</h4>
              </div>
            </div>

            <div className="space-y-5 text-sm font-semibold text-slate-300">
              {/* Email Contact Card */}
              <div className="flex items-center justify-between gap-4 bg-white/2 border border-white/5 p-5 rounded-2xl hover:border-brand/25 transition-all">
                <div className="flex items-center gap-4">
                  <Mail size={20} className="text-brand" />
                  <div>
                    <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-widest block">Direct Contact Email</span>
                    <a href="mailto:arghyag545@gmail.com" className="text-slate-200 hover:text-white transition-colors block mt-1 text-sm sm:text-base">
                      arghyag545@gmail.com
                    </a>
                  </div>
                </div>
                <button
                  onClick={handleCopyEmail}
                  className="bg-white/5 border border-white/8 hover:bg-white/10 hover:border-brand/30 p-2.5 rounded-xl cursor-pointer transition-all active:scale-95"
                  title="Copy email to clipboard"
                >
                  {copied ? <ClipboardCheck size={16} className="text-emerald-400" /> : <Clipboard size={16} className="text-slate-400 hover:text-slate-200" />}
                </button>
              </div>

              {/* LinkedIn Contact Card */}
              <a 
                href="https://www.linkedin.com/in/arghya007" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="flex items-center justify-between gap-4 bg-white/2 border border-white/5 p-5 rounded-2xl hover:border-brand/25 transition-all hover:bg-white/[0.04]"
              >
                <div className="flex items-center gap-4">
                  <Linkedin size={20} className="text-[#0a66c2]" />
                  <div>
                    <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-widest block">Professional LinkedIn</span>
                    <span className="text-slate-200 block mt-1 text-sm sm:text-base">
                      linkedin.com/in/arghya007
                    </span>
                  </div>
                </div>
                <div className="bg-white/5 border border-white/8 p-2.5 rounded-xl text-slate-400">
                  <ExternalLink size={16} />
                </div>
              </a>

              {/* GitHub Contact Card */}
              <a 
                href="https://github.com/arghyag545-collab" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="flex items-center justify-between gap-4 bg-white/2 border border-white/5 p-5 rounded-2xl hover:border-cyan-400/25 transition-all hover:bg-white/[0.04]"
              >
                <div className="flex items-center gap-4">
                  <GitBranch size={20} className="text-cyan-400" />
                  <div>
                    <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-widest block">Collab GitHub Profile</span>
                    <span className="text-slate-200 block mt-1 text-sm sm:text-base">
                      github.com/arghyag545-collab
                    </span>
                  </div>
                </div>
                <div className="bg-white/5 border border-white/8 p-2.5 rounded-xl text-slate-400">
                  <ExternalLink size={16} />
                </div>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 8: FINAL CINEMATIC CTA ────────────────────────────────────── */}
      <section className="relative z-10 w-full border-t border-white/5 py-28 select-none text-center">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-brand/5 rounded-full blur-[150px] pointer-events-none" />
        
        <div className="max-w-5xl mx-auto px-6 space-y-8 relative">
          <span className="bg-brand/10 text-brand px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest border border-brand/20">
            Get Started
          </span>
          
          <h2 className="text-4xl sm:text-6xl font-black tracking-tight text-white uppercase leading-tight">
            Accelerate Downstream Discovery
          </h2>
          
          <p className="text-slate-400 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed font-semibold">
            From physical pathways to publication-grade research portfolios—all in one secure, offline-first scientific intelligence platform.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-5 pt-4">
            <button
              onClick={() => navigate('/dashboard')}
              className="group px-9 py-5 rounded-xl bg-brand hover:bg-brand-light text-slate-900 text-xs font-black uppercase tracking-widest transition-all cursor-pointer shadow-lg shadow-brand/25 flex items-center gap-3.5"
            >
              Launch Platform Dashboard
              <ArrowRight size={16} className="group-hover:translate-x-1.5 transition-transform text-slate-900" />
            </button>
            
            <a
              href="#demo"
              className="px-9 py-5 border border-white/10 hover:border-brand/45 rounded-xl bg-white/[0.02] hover:bg-brand/6 text-slate-200 text-xs font-black uppercase tracking-widest transition-all cursor-pointer flex items-center gap-2"
            >
              Explore Demo Workspaces
            </a>
          </div>
        </div>
      </section>

      {/* ── FOOTER ─────────────────────────────────────────────────────────────── */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-6 py-12 flex flex-col sm:flex-row items-center justify-between border-t border-white/5 mt-auto text-slate-500 text-xs sm:text-sm font-bold uppercase tracking-wider select-none">
        <span>© {new Date().getFullYear()} Pharmix.Analyzer. All Rights Reserved.</span>
        <span>Offline-First Research-Grade Systems Pharmacology Workbench</span>
      </footer>
    </div>
  );
}

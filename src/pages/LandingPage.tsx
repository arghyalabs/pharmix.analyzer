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
            className="text-5xl sm:text-6xl lg:text-7xl font-black tracking-tight text-white leading-[1.1] uppercase"
          >
            Explainable Biomedical <br />
            <span className="bg-gradient-to-r from-brand via-cyan-400 to-emerald-400 bg-clip-text text-transparent drop-shadow-[0_0_35px_rgba(99,102,241,0.25)] animate-pulse">
              Discovery Operating System
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-slate-300 text-base sm:text-lg lg:text-xl max-w-2xl leading-relaxed font-semibold"
          >
            Drug Repurposing • Transcriptomics • Semantic Biology • Hypothesis Generation • Scientific Graph Intelligence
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
            className="w-full bg-slate-950/75 border border-white/10 p-6 sm:p-8 rounded-3xl backdrop-blur-md shadow-2xl flex flex-col items-center justify-center relative overflow-hidden"
          >
            {/* Breathing membrane backdrop */}
            <motion.div
              className="absolute inset-0 rounded-3xl pointer-events-none"
              style={{ background: 'radial-gradient(ellipse at 50% 50%, rgba(99,102,241,0.08) 0%, rgba(6,180,200,0.04) 40%, rgba(16,185,129,0.02) 70%, transparent 100%)' }}
              animate={{ scale: [1, 1.05, 1], opacity: [0.6, 0.9, 0.6] }}
              transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }}
            />

            {/* Scientific HUD Border Highlights */}
            <div className="absolute top-3 left-6 flex items-center gap-1.5 text-[8px] sm:text-[9px] font-black tracking-widest text-slate-500 uppercase">
              <span className="w-1.5 h-1.5 rounded-full bg-brand animate-ping" />
              <span>Real-Time In-Silico Simulation</span>
            </div>
            <div className="absolute top-3 right-6 text-[8px] sm:text-[9px] font-black tracking-widest text-emerald-400 uppercase">
              <span>SOLVENT ACCESSIBLE</span>
            </div>

            <svg className="w-full h-auto max-w-[440px] relative z-10" viewBox="0 0 500 500" fill="none">
              <defs>
                <filter id="sci-glow-cyan" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="5" result="blur" />
                  <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
                </filter>
                <filter id="sci-glow-brand" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="6" result="blur" />
                  <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
                </filter>
                <filter id="sci-glow-emerald" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
                </filter>
                <filter id="sci-glow-amber" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
                </filter>
                
                <linearGradient id="dnaGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity="0.8" />
                  <stop offset="50%" stopColor="#06b6d4" stopOpacity="0.8" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.8" />
                </linearGradient>
                <linearGradient id="pocketGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="rgba(99, 102, 241, 0.15)" />
                  <stop offset="50%" stopColor="rgba(6, 182, 212, 0.08)" />
                  <stop offset="100%" stopColor="transparent" />
                </linearGradient>
              </defs>

              {/* Grid backdrop */}
              <pattern id="sciGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.015)" strokeWidth="1" />
              </pattern>
              <rect width="500" height="500" fill="url(#sciGrid)" />

              {/* ─────────────────────────────────────────────────────────────
                  PART 1: 3D DNA DOUBLE HELIX (Top Section, y: 30-90)
                  ───────────────────────────────────────────────────────────── */}
              <g id="dna-helix" className="opacity-80">
                {/* Sine Wave Strand A */}
                <motion.path
                  d="M 40,60 C 90,95 130,25 180,60 C 230,95 270,25 320,60 C 370,95 410,25 460,60"
                  stroke="url(#dnaGrad)"
                  strokeWidth="1.5"
                  fill="none"
                  animate={{ strokeDashoffset: [0, -100] }}
                  transition={{ repeat: Infinity, duration: 12, ease: "linear" }}
                />
                {/* Sine Wave Strand B (Out of Phase) */}
                <motion.path
                  d="M 40,60 C 90,25 130,95 180,60 C 230,25 270,95 320,60 C 370,25 410,95 460,60"
                  stroke="url(#dnaGrad)"
                  strokeWidth="1.5"
                  strokeDasharray="4 2"
                  fill="none"
                  animate={{ strokeDashoffset: [0, 100] }}
                  transition={{ repeat: Infinity, duration: 12, ease: "linear" }}
                />
                
                {/* Base-Pair Connections (Rungs) with Pulsing Nucleotides */}
                {[
                  { x: 65, ya: 48, yb: 72, color: "#6366f1", label1: "A", label2: "T" },
                  { x: 100, ya: 78, yb: 42, color: "#06b6d4", label1: "G", label2: "C" },
                  { x: 145, ya: 40, yb: 80, color: "#10b981", label1: "T", label2: "A" },
                  { x: 200, ya: 75, yb: 45, color: "#f59e0b", label1: "C", label2: "G" },
                  { x: 250, ya: 45, yb: 75, color: "#6366f1", label1: "A", label2: "T" },
                  { x: 295, ya: 78, yb: 42, color: "#06b6d4", label1: "G", label2: "C" },
                  { x: 345, ya: 42, yb: 78, color: "#10b981", label1: "C", label2: "G" },
                  { x: 395, ya: 75, yb: 45, color: "#f59e0b", label1: "T", label2: "A" },
                  { x: 435, ya: 48, yb: 72, color: "#6366f1", label1: "A", label2: "T" }
                ].map((bp, i) => (
                  <g key={i}>
                    <line x1={bp.x} y1={bp.ya} x2={bp.x} y2={bp.yb} stroke="rgba(255,255,255,0.15)" strokeWidth="0.8" />
                    {/* Nucleotide Node A */}
                    <motion.circle
                      cx={bp.x}
                      cy={bp.ya}
                      r="3.5"
                      fill={bp.color}
                      animate={{ scale: [1, 1.3, 1] }}
                      transition={{ repeat: Infinity, duration: 2.5, delay: i * 0.2 }}
                    />
                    {/* Nucleotide Node B */}
                    <motion.circle
                      cx={bp.x}
                      cy={bp.yb}
                      r="3.5"
                      fill={bp.color}
                      animate={{ scale: [1, 1.3, 1] }}
                      transition={{ repeat: Infinity, duration: 2.5, delay: (i + 1) * 0.2 }}
                    />
                    <text x={bp.x} y={bp.ya - 6} fill="rgba(255,255,255,0.4)" fontSize="5.5" fontWeight="900" textAnchor="middle">{bp.label1}</text>
                    <text x={bp.x} y={bp.yb + 11} fill="rgba(255,255,255,0.4)" fontSize="5.5" fontWeight="900" textAnchor="middle">{bp.label2}</text>
                  </g>
                ))}
              </g>

              {/* ─────────────────────────────────────────────────────────────
                  PART 2: ACTIVE SITE PROTEIN BINDING POCKET (y: 110-270)
                  ───────────────────────────────────────────────────────────── */}
              {/* Pocket Membrane Backing */}
              <path
                d="M 100,160 C 130,120 180,120 220,130 C 270,140 280,120 320,140 C 370,160 400,130 420,160 C 390,260 300,285 250,280 C 190,275 120,260 100,160 Z"
                fill="url(#pocketGrad)"
                stroke="rgba(99,102,241,0.08)"
                strokeWidth="1"
              />

              {/* Active Site Cavity Contour Line */}
              <path
                d="M 90,170 C 130,125 180,125 210,135 C 240,145 280,115 330,140 C 380,165 410,135 430,180 C 400,270 310,290 250,285 C 180,280 120,265 90,170"
                stroke="#6366f1"
                strokeWidth="1.2"
                strokeOpacity="0.25"
                fill="none"
              />

              {/* Amino Acid Pocket Residues (Key interaction nodes) */}
              {[
                { x: 120, y: 140, label: "TYR-185", color: "#10b981", desc: "π-π stacking" },
                { x: 215, y: 125, label: "GLU-96", color: "#06b6d4", desc: "H-donor" },
                { x: 310, y: 120, label: "ASP-124", color: "#6366f1", desc: "Electrostatic" },
                { x: 395, y: 155, label: "PHE-208", color: "#10b981", desc: "Hydrophobic" },
                { x: 130, y: 245, label: "GLY-201", color: "#f59e0b", desc: "Backbone" },
                { x: 360, y: 255, label: "TRP-101", color: "#6366f1", desc: "Aromatic" }
              ].map((res, idx) => (
                <g key={idx}>
                  {/* Subtle pulsing anchor */}
                  <motion.circle
                    cx={res.x}
                    cy={res.y}
                    r="4"
                    fill={res.color}
                    fillOpacity="0.2"
                    stroke={res.color}
                    strokeWidth="1"
                    animate={{ r: [4, 6, 4], strokeOpacity: [0.4, 0.9, 0.4] }}
                    transition={{ repeat: Infinity, duration: 3, delay: idx * 0.4 }}
                  />
                  <circle cx={res.x} cy={res.y} r="1.5" fill={res.color} />
                  <text x={res.x} y={res.y - 8} fill="#94a3b8" fontSize="6" fontWeight="800" textAnchor="middle">{res.label}</text>
                  <text x={res.x} y={res.y + 11} fill="rgba(148,163,184,0.4)" fontSize="4.5" fontWeight="600" textAnchor="middle">{res.desc}</text>
                </g>
              ))}

              {/* ── DRUG DOCKING SIMULATION ── */}
              {/* The Ligand Group: floats, docks, forms bonds, and releases in a periodic 8-second cycle */}
              <motion.g
                id="ligand-metformin"
                animate={{
                  x: [90, 0, 0, 90],
                  y: [20, 0, 0, 20],
                  rotate: [12, 0, 0, -12]
                }}
                transition={{
                  repeat: Infinity,
                  duration: 9,
                  ease: "easeInOut"
                }}
              >
                {/* Glowing aura around ligand, strongest during binding phase (middle of the cycle) */}
                <motion.circle
                  cx="250"
                  cy="195"
                  r="35"
                  fill="rgba(6,182,212,0.15)"
                  filter="url(#sci-glow-cyan)"
                  animate={{
                    scale: [0.8, 1.2, 1.2, 0.8],
                    opacity: [0, 1, 1, 0]
                  }}
                  transition={{ repeat: Infinity, duration: 9, ease: "easeInOut" }}
                />

                {/* Ligand Skeletal Structure (Metformin double guanidine chains) */}
                {/* Bonds */}
                <line x1="210" y1="195" x2="230" y2="185" stroke="#fff" strokeWidth="2" strokeOpacity="0.8" />
                <line x1="230" y1="185" x2="250" y2="195" stroke="#fff" strokeWidth="2" strokeOpacity="0.8" />
                <line x1="250" y1="195" x2="270" y2="185" stroke="#fff" strokeWidth="2" strokeOpacity="0.8" />
                <line x1="270" y1="185" x2="290" y2="195" stroke="#fff" strokeWidth="2" strokeOpacity="0.8" />
                {/* Double Bond for Carbonyl-imines */}
                <line x1="232" y1="181" x2="232" y2="162" stroke="#60a5fa" strokeWidth="1.2" strokeOpacity="0.8" />
                <line x1="228" y1="181" x2="228" y2="162" stroke="#60a5fa" strokeWidth="1.2" strokeOpacity="0.8" />
                <line x1="272" y1="181" x2="272" y2="162" stroke="#60a5fa" strokeWidth="1.2" strokeOpacity="0.8" />
                <line x1="268" y1="181" x2="268" y2="162" stroke="#60a5fa" strokeWidth="1.2" strokeOpacity="0.8" />
                {/* Offshoots */}
                <line x1="210" y1="195" x2="195" y2="185" stroke="#fff" strokeWidth="1.5" strokeOpacity="0.7" />
                <line x1="210" y1="195" x2="195" y2="205" stroke="#fff" strokeWidth="1.5" strokeOpacity="0.7" />
                <line x1="290" y1="195" x2="305" y2="185" stroke="#fff" strokeWidth="1.5" strokeOpacity="0.7" />

                {/* Atoms */}
                {/* Central Guanidines (Carbons) */}
                <circle cx="230" cy="185" r="5" fill="#475569" stroke="#94a3b8" strokeWidth="1" />
                <text x="230" y="187" fill="#fff" fontSize="5" fontWeight="950" textAnchor="middle">C</text>
                
                <circle cx="270" cy="185" r="5" fill="#475569" stroke="#94a3b8" strokeWidth="1" />
                <text x="270" y="187" fill="#fff" fontSize="5" fontWeight="950" textAnchor="middle">C</text>

                {/* Imines (N=C) */}
                <circle cx="230" cy="160" r="5" fill="#2563eb" stroke="#60a5fa" strokeWidth="1" />
                <text x="230" y="162" fill="#fff" fontSize="5" fontWeight="950" textAnchor="middle">NH</text>

                <circle cx="270" cy="160" r="5" fill="#2563eb" stroke="#60a5fa" strokeWidth="1" />
                <text x="270" y="162" fill="#fff" fontSize="5" fontWeight="950" textAnchor="middle">NH</text>

                {/* Central Bridge Nitrogen */}
                <circle cx="250" cy="195" r="5" fill="#2563eb" stroke="#60a5fa" strokeWidth="1" />
                <text x="250" y="197" fill="#fff" fontSize="5" fontWeight="950" textAnchor="middle">NH</text>

                {/* End Dimethyl Nitrogens */}
                <circle cx="210" cy="195" r="5" fill="#2563eb" stroke="#60a5fa" strokeWidth="1" />
                <text x="210" y="197" fill="#fff" fontSize="5" fontWeight="950" textAnchor="middle">N</text>

                <circle cx="290" cy="195" r="5" fill="#2563eb" stroke="#60a5fa" strokeWidth="1" />
                <text x="290" y="197" fill="#fff" fontSize="5" fontWeight="950" textAnchor="middle">NH₂</text>

                {/* Methyl branches */}
                <circle cx="195" cy="185" r="4.5" fill="#475569" stroke="#94a3b8" strokeWidth="1" />
                <text x="195" y="187" fill="#fff" fontSize="4" fontWeight="950" textAnchor="middle">CH₃</text>
                <circle cx="195" cy="205" r="4.5" fill="#475569" stroke="#94a3b8" strokeWidth="1" />
                <text x="195" y="207" fill="#fff" fontSize="4" fontWeight="950" textAnchor="middle">CH₃</text>
              </motion.g>

              {/* Hydrogen Bonds & Distance Indicators: only fully illuminate during docking phase */}
              <g id="hydrogen-bonds">
                {/* Bond to GLU-96 */}
                <motion.line
                  x1="215" y1="125" x2="230" y2="185"
                  stroke="#fbbf24"
                  strokeWidth="1.2"
                  strokeDasharray="3 2"
                  animate={{
                    opacity: [0, 0.85, 0.85, 0],
                    strokeDashoffset: [0, -10]
                  }}
                  transition={{ repeat: Infinity, duration: 9, ease: "easeInOut" }}
                />
                <motion.g
                  animate={{ opacity: [0, 1, 1, 0] }}
                  transition={{ repeat: Infinity, duration: 9, ease: "easeInOut" }}
                >
                  <rect x="202" y="148" width="22" height="7.5" rx="2" fill="rgba(15,23,42,0.85)" stroke="#fbbf24" strokeWidth="0.4" />
                  <text x="213" y="154" fill="#fbbf24" fontSize="4.5" fontWeight="900" textAnchor="middle">2.84 Å</text>
                </motion.g>

                {/* Bond to ASP-124 */}
                <motion.line
                  x1="310" y1="120" x2="290" y2="195"
                  stroke="#fbbf24"
                  strokeWidth="1.2"
                  strokeDasharray="3 2"
                  animate={{
                    opacity: [0, 0.8, 0.8, 0],
                    strokeDashoffset: [0, 10]
                  }}
                  transition={{ repeat: Infinity, duration: 9, ease: "easeInOut" }}
                />
                <motion.g
                  animate={{ opacity: [0, 1, 1, 0] }}
                  transition={{ repeat: Infinity, duration: 9, ease: "easeInOut" }}
                >
                  <rect x="303" y="152" width="22" height="7.5" rx="2" fill="rgba(15,23,42,0.85)" stroke="#fbbf24" strokeWidth="0.4" />
                  <text x="314" y="158" fill="#fbbf24" fontSize="4.5" fontWeight="900" textAnchor="middle">3.01 Å</text>
                </motion.g>

                {/* Bond to GLY-201 */}
                <motion.line
                  x1="130" y1="245" x2="195" y2="205"
                  stroke="#fbbf24"
                  strokeWidth="1"
                  strokeDasharray="3 2"
                  animate={{
                    opacity: [0, 0.7, 0.7, 0]
                  }}
                  transition={{ repeat: Infinity, duration: 9, ease: "easeInOut" }}
                />
                <motion.g
                  animate={{ opacity: [0, 1, 1, 0] }}
                  transition={{ repeat: Infinity, duration: 9, ease: "easeInOut" }}
                >
                  <rect x="150" y="220" width="22" height="7.5" rx="2" fill="rgba(15,23,42,0.85)" stroke="#fbbf24" strokeWidth="0.4" />
                  <text x="161" y="226" fill="#fbbf24" fontSize="4.5" fontWeight="900" textAnchor="middle">3.12 Å</text>
                </motion.g>
              </g>

              {/* ─────────────────────────────────────────────────────────────
                  PART 3: TRANSMEMBRANE RECEPTOR & DOWNSTREAM CASCADE (y: 290-440)
                  ───────────────────────────────────────────────────────────── */}
              {/* Membrane Bilayer representation (snug lipid heads) */}
              <g id="membrane" className="opacity-40">
                {/* Upper Membrane Layer */}
                <path d="M 50,305 L 450,305" stroke="#334155" strokeWidth="1" strokeDasharray="6 3" />
                {/* Lower Membrane Layer */}
                <path d="M 50,317 L 450,317" stroke="#334155" strokeWidth="1" strokeDasharray="6 3" />
                {/* Transmembrane G-Protein Channel */}
                <rect x="235" y="295" width="30" height="30" rx="3" fill="#1e293b" stroke="#6366f1" strokeWidth="1.2" />
                <line x1="250" y1="295" x2="250" y2="325" stroke="#6366f1" strokeWidth="1.2" strokeDasharray="3 3" />
              </g>

              {/* Activated transduction signal from ligand binding event */}
              <motion.circle
                cx="250"
                cy="310"
                r="6"
                fill="#06b6d4"
                filter="url(#sci-glow-cyan)"
                animate={{
                  scale: [1, 2.5, 1],
                  opacity: [0, 0.8, 0]
                }}
                transition={{ repeat: Infinity, duration: 9, ease: "easeInOut" }}
              />

              {/* Signalling Flow Paths */}
              {/* Receptor → PRKAA1 (Target 1) */}
              <motion.path
                d="M 250,325 Q 180,335 160,370"
                stroke="#6366f1"
                strokeWidth="1.5"
                strokeDasharray="4 2"
                fill="none"
                animate={{ strokeDashoffset: [0, -12] }}
                transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
              />
              {/* Receptor → SIRT1 (Target 2) */}
              <motion.path
                d="M 250,325 L 250,370"
                stroke="#10b981"
                strokeWidth="1.5"
                strokeDasharray="4 2"
                fill="none"
                animate={{ strokeDashoffset: [0, 12] }}
                transition={{ repeat: Infinity, duration: 2.5, ease: "linear" }}
              />
              {/* Receptor → mTORC1 (Feedback Target) */}
              <motion.path
                d="M 250,325 Q 320,335 340,370"
                stroke="#06b6d4"
                strokeWidth="1.5"
                strokeDasharray="4 2"
                fill="none"
                animate={{ strokeDashoffset: [0, -12] }}
                transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
              />

              {/* Phosphorylation cascade dynamic packets */}
              <motion.circle r="3.5" fill="#6366f1" filter="url(#sci-glow-cyan)"
                animate={{ cx: [250, 180, 160], cy: [325, 335, 370], opacity: [0, 1, 0] }}
                transition={{ repeat: Infinity, duration: 4.5, delay: 2, ease: "easeInOut" }}
              />
              <motion.circle r="3.5" fill="#10b981" filter="url(#sci-glow-emerald)"
                animate={{ cx: [250, 250, 250], cy: [325, 345, 370], opacity: [0, 1, 0] }}
                transition={{ repeat: Infinity, duration: 4, delay: 2.5, ease: "easeInOut" }}
              />

              {/* ── KINASE TARGET NODES ── */}
              {/* PRKAA1 Node */}
              <g transform="translate(160, 375)">
                <motion.circle
                  cx="0"
                  cy="0"
                  r="13"
                  fill="#1e1b4b"
                  stroke="#6366f1"
                  strokeWidth="1.5"
                  animate={{ r: [13, 14.5, 13] }}
                  transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
                />
                <text x="0" y="3" fill="#fff" fontSize="5.5" fontWeight="900" textAnchor="middle">AMPKα</text>
                {/* Pulsing Phosphate Badge */}
                <motion.g
                  transform="translate(10, -10)"
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 8, ease: "linear" }}
                >
                  <circle cx="0" cy="0" r="5.5" fill="#eab308" filter="url(#sci-glow-amber)" stroke="#fff" strokeWidth="0.5" />
                  <text x="0" y="2" fill="#0f172a" fontSize="5" fontWeight="950" textAnchor="middle">P</text>
                </motion.g>
              </g>

              {/* SIRT1 Node */}
              <g transform="translate(250, 375)">
                <motion.circle
                  cx="0"
                  cy="0"
                  r="13"
                  fill="#022c22"
                  stroke="#10b981"
                  strokeWidth="1.5"
                  animate={{ r: [13, 14.5, 13] }}
                  transition={{ repeat: Infinity, duration: 3, ease: "easeInOut", delay: 0.5 }}
                />
                <text x="0" y="3" fill="#fff" fontSize="5.5" fontWeight="900" textAnchor="middle">SIRT1</text>
                {/* Pulsing Phosphate Badge */}
                <motion.g
                  transform="translate(10, -10)"
                  animate={{ rotate: -360 }}
                  transition={{ repeat: Infinity, duration: 6, ease: "linear" }}
                >
                  <circle cx="0" cy="0" r="5.5" fill="#eab308" filter="url(#sci-glow-amber)" stroke="#fff" strokeWidth="0.5" />
                  <text x="0" y="2" fill="#0f172a" fontSize="5" fontWeight="950" textAnchor="middle">P</text>
                </motion.g>
              </g>

              {/* mTORC1 Node */}
              <g transform="translate(340, 375)">
                <motion.circle
                  cx="0"
                  cy="0"
                  r="13"
                  fill="#083344"
                  stroke="#06b6d4"
                  strokeWidth="1.5"
                  animate={{ r: [13, 14.5, 13] }}
                  transition={{ repeat: Infinity, duration: 3, ease: "easeInOut", delay: 1 }}
                />
                <text x="0" y="3" fill="#fff" fontSize="5" fontWeight="900" textAnchor="middle">mTORC1</text>
                {/* Dephosphorylation Inhibitor marker */}
                <motion.g
                  transform="translate(10, -10)"
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ repeat: Infinity, duration: 2.5 }}
                >
                  <circle cx="0" cy="0" r="5.5" fill="#ef4444" stroke="#fff" strokeWidth="0.5" />
                  <text x="0" y="1.5" fill="#fff" fontSize="5.5" fontWeight="950" textAnchor="middle">⊣</text>
                </motion.g>
              </g>

              {/* Downstream biological effect indicators */}
              <path d="M 160,392 C 160,425 210,425 250,425" stroke="rgba(99,102,241,0.25)" strokeWidth="1" strokeDasharray="3 3" fill="none" />
              <path d="M 250,392 L 250,425" stroke="rgba(16,185,129,0.25)" strokeWidth="1" strokeDasharray="3 3" fill="none" />
              <path d="M 340,392 C 340,425 290,425 250,425" stroke="rgba(6,182,212,0.25)" strokeWidth="1" strokeDasharray="3 3" fill="none" />

              <g transform="translate(250, 432)">
                <rect x="-80" y="-8" width="160" height="15" rx="3.5" fill="rgba(15,23,42,0.9)" stroke="rgba(255,255,255,0.06)" strokeWidth="0.8" />
                <motion.text
                  x="0"
                  y="2.5"
                  fill="#cbd5e1"
                  fontSize="5.5"
                  fontWeight="900"
                  letterSpacing="1"
                  textAnchor="middle"
                  animate={{ opacity: [0.5, 1, 0.5] }}
                  transition={{ repeat: Infinity, duration: 3 }}
                >
                  BIOLOGICAL OUTCOME: METABOLIC HOMEOSTASIS
                </motion.text>
              </g>
            </svg>

            {/* ─────────────────────────────────────────────────────────────
                PART 4: SCIENTIFIC TELEMETRY CONSOLE OVERLAY PANEL
                ───────────────────────────────────────────────────────────── */}
            <div className="w-full mt-4 bg-slate-900/90 border border-white/5 rounded-2xl p-4 font-mono text-[9px] sm:text-[10px] text-slate-400 space-y-2.5 relative select-none">
              <div className="flex justify-between items-center border-b border-white/5 pb-2">
                <span className="text-slate-500 font-bold uppercase tracking-wider">Ligand Docking Scores</span>
                <span className="bg-brand/10 text-brand px-2 py-0.5 rounded text-[8px] font-black uppercase">Active Cycle</span>
              </div>
              <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 leading-relaxed">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-semibold">Affinity (ΔG):</span>
                  <motion.span
                    className="text-emerald-400 font-black"
                    animate={{ opacity: [0.7, 1, 0.7] }}
                    transition={{ repeat: Infinity, duration: 4 }}
                  >
                    -9.42 kcal/mol
                  </motion.span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-semibold">K_d Value:</span>
                  <span className="text-cyan-400 font-black">1.48e-8 M</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-semibold">RMSD Score:</span>
                  <span className="text-emerald-400 font-bold">0.72 Å (Pass)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-semibold">Binding Sites:</span>
                  <span className="text-slate-300 font-bold">3 H-Bonds</span>
                </div>
              </div>
              
              <div className="pt-2 border-t border-white/5 flex items-center gap-2">
                <span className="text-slate-500 font-bold uppercase tracking-widest text-[8px] shrink-0">Sequence Alignment:</span>
                <div className="w-full bg-slate-950/80 rounded border border-white/5 px-2 py-1 overflow-hidden relative h-[18px]">
                  <motion.div
                    className="absolute text-brand font-black tracking-widest text-[8px] whitespace-nowrap"
                    animate={{ x: [180, -180] }}
                    transition={{ repeat: Infinity, duration: 8, ease: "linear" }}
                  >
                    MET-GLY-SER-HIS-GLU-ASP-TYR-LEU-VAL-ALA-THR-LYS-PRKAA1-ALIGN-99.8%
                  </motion.div>
                </div>
              </div>
            </div>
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
                    <div className="bg-[#0b0d10] p-6 rounded-2xl border border-white/5 flex flex-col justify-between relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-24 h-24 bg-brand/5 rounded-full blur-[40px] pointer-events-none" />
                      <span className="text-xs text-slate-500 font-extrabold uppercase tracking-wider">Molecular Resolution Telemetry</span>
                      <div className="mt-3 space-y-2">
                        <motion.div className="flex items-center gap-2 font-mono text-sm" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>
                          <span className="text-slate-500">Input:</span>
                          <motion.span className="text-slate-200" animate={{ opacity: [0.5, 1, 0.5] }} transition={{ repeat: Infinity, duration: 2 }}>Metformin</motion.span>
                          <motion.span className="text-emerald-400 text-[10px] font-black" animate={{ scale: [0.9, 1.1, 0.9] }} transition={{ repeat: Infinity, duration: 1.5 }}>✓ MATCHED</motion.span>
                        </motion.div>
                        <motion.div className="flex items-center gap-2 font-mono text-sm" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}>
                          <span className="text-brand">ChEMBL:</span>
                          <span className="text-slate-200">CHEMBL1431</span>
                          <motion.div className="h-1.5 w-1.5 rounded-full bg-brand" animate={{ scale: [1, 1.8, 1], opacity: [1, 0.5, 1] }} transition={{ repeat: Infinity, duration: 1 }} />
                        </motion.div>
                        <motion.div className="flex items-center gap-2 font-mono text-sm" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 }}>
                          <span className="text-slate-500">Target:</span>
                          <span className="text-cyan-400 font-bold">PRKAA1</span>
                          <span className="text-slate-600 text-xs">(AMPK Subunit)</span>
                        </motion.div>
                        <motion.div className="h-0.5 bg-gradient-to-r from-brand via-cyan-400 to-emerald-400 rounded-full mt-2" initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 1.5, delay: 0.6 }} />
                      </div>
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
                    <div className="bg-[#0b0d10] p-6 rounded-2xl border border-white/5 relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-20 h-20 bg-cyan-400/5 rounded-full blur-[30px] pointer-events-none" />
                      <svg viewBox="0 0 260 120" className="w-full h-auto" fill="none">
                        {/* Bell curve */}
                        <path d="M 10,100 Q 30,98 50,90 Q 80,70 110,30 Q 130,10 150,30 Q 180,70 210,90 Q 230,98 250,100" stroke="#6366f1" strokeWidth="2" strokeOpacity="0.6" fill="none" />
                        <path d="M 10,100 Q 30,98 50,90 Q 80,70 110,30 Q 130,10 150,30 Q 180,70 210,90 Q 230,98 250,100 L 250,100 L 10,100 Z" fill="url(#bellGrad)" fillOpacity="0.15" />
                        <defs><linearGradient id="bellGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6366f1" /><stop offset="100%" stopColor="transparent" /></linearGradient></defs>
                        {/* Significance threshold line */}
                        <motion.line x1="85" y1="5" x2="85" y2="105" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="4 3" animate={{ x1: [60, 85, 60], x2: [60, 85, 60] }} transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }} />
                        <motion.text x="85" y="115" fill="#ef4444" fontSize="8" fontWeight="800" textAnchor="middle" animate={{ x: [60, 85, 60] }} transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}>p &lt; 0.05</motion.text>
                        {/* Data point */}
                        <motion.circle r="4" fill="#10b981" animate={{ cx: [70, 75, 70], cy: [55, 50, 55] }} transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }} />
                        <text x="130" y="115" fill="#475569" fontSize="7" fontWeight="700" textAnchor="middle">DISTRIBUTION UNDER H₀</text>
                      </svg>
                      <div className="flex justify-between mt-3 text-[10px] font-black uppercase tracking-wider">
                        <span className="text-brand">Fisher p = 1.20×10⁻⁴</span>
                        <span className="text-cyan-400">Z = -2.14</span>
                        <span className="text-emerald-400">MCI 86.7%</span>
                      </div>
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
                    <div className="bg-[#0b0d10] p-6 rounded-2xl border border-white/5 flex flex-col justify-center relative overflow-hidden">
                      <div className="absolute top-0 left-0 w-20 h-20 bg-emerald-400/5 rounded-full blur-[30px] pointer-events-none" />
                      <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wider mb-3">Gene Expression Waterfall</span>
                      <div className="flex items-end gap-1 h-16">
                        {[65, 82, 45, 91, 72, 58, 88, 37, 76, 69, 95, 50].map((h, i) => (
                          <motion.div
                            key={i}
                            className={`flex-1 rounded-t-sm ${i % 2 === 0 ? 'bg-emerald-400/70' : 'bg-rose-400/70'}`}
                            initial={{ height: 0 }}
                            animate={{ height: `${h}%` }}
                            transition={{ duration: 0.6, delay: i * 0.05, ease: 'easeOut' }}
                          />
                        ))}
                      </div>
                      <div className="flex justify-between mt-2 text-[9px] font-black uppercase tracking-wider">
                        <span className="text-emerald-400">▲ Upregulated</span>
                        <span className="text-rose-400">▼ Downregulated</span>
                      </div>
                      <motion.div className="h-0.5 bg-gradient-to-r from-emerald-400 to-rose-400 rounded-full mt-3" initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 1.2, delay: 0.6 }} />
                      <div className="flex justify-between text-xs text-slate-500 font-extrabold uppercase tracking-wider mt-2">
                        <span>Consensus Reversal</span>
                        <span className="text-emerald-400 font-black text-sm">81.0%</span>
                      </div>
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
                    <div className="bg-[#0b0d10] p-6 rounded-2xl border border-white/5 relative overflow-hidden">
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 bg-brand/5 rounded-full blur-[30px] pointer-events-none" />
                      <svg viewBox="0 0 220 160" className="w-full h-auto" fill="none">
                        {/* Central concept hub */}
                        <motion.circle cx="110" cy="80" r="16" fill="#6366f1" fillOpacity="0.2" stroke="#6366f1" strokeWidth="1" animate={{ r: [16, 18, 16], strokeOpacity: [0.4, 0.8, 0.4] }} transition={{ repeat: Infinity, duration: 3 }} />
                        <text x="110" y="83" fill="#a5b4fc" fontSize="6" fontWeight="800" textAnchor="middle">QUERY</text>
                        {/* Orbiting concept nodes */}
                        <motion.circle r="10" fill="#10b981" fillOpacity="0.25" stroke="#10b981" strokeWidth="0.8" animate={{ cx: [170, 160, 170], cy: [45, 50, 45] }} transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }} />
                        <motion.text fontSize="5" fill="#6ee7b7" fontWeight="700" textAnchor="middle" animate={{ x: [170, 160, 170], y: [48, 53, 48] }} transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}>Insulin R.</motion.text>
                        <motion.circle r="9" fill="#06b6d4" fillOpacity="0.25" stroke="#06b6d4" strokeWidth="0.8" animate={{ cx: [50, 55, 50], cy: [40, 35, 40] }} transition={{ repeat: Infinity, duration: 5, ease: 'easeInOut' }} />
                        <motion.text fontSize="5" fill="#67e8f9" fontWeight="700" textAnchor="middle" animate={{ x: [50, 55, 50], y: [43, 38, 43] }} transition={{ repeat: Infinity, duration: 5, ease: 'easeInOut' }}>Mito Resp.</motion.text>
                        <motion.circle r="8" fill="#f59e0b" fillOpacity="0.25" stroke="#f59e0b" strokeWidth="0.8" animate={{ cx: [170, 175, 170], cy: [120, 125, 120] }} transition={{ repeat: Infinity, duration: 3.5, ease: 'easeInOut' }} />
                        <motion.text fontSize="5" fill="#fbbf24" fontWeight="700" textAnchor="middle" animate={{ x: [170, 175, 170], y: [123, 128, 123] }} transition={{ repeat: Infinity, duration: 3.5, ease: 'easeInOut' }}>Gluconeo.</motion.text>
                        {/* Gravity links */}
                        <motion.line x1="110" y1="80" stroke="#10b981" strokeWidth="0.8" strokeOpacity="0.3" strokeDasharray="3 3" animate={{ x2: [170, 160, 170], y2: [45, 50, 45], strokeOpacity: [0.2, 0.5, 0.2] }} transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }} />
                        <motion.line x1="110" y1="80" stroke="#06b6d4" strokeWidth="0.8" strokeOpacity="0.3" strokeDasharray="3 3" animate={{ x2: [50, 55, 50], y2: [40, 35, 40], strokeOpacity: [0.2, 0.5, 0.2] }} transition={{ repeat: Infinity, duration: 5, ease: 'easeInOut' }} />
                        <motion.line x1="110" y1="80" stroke="#f59e0b" strokeWidth="0.8" strokeOpacity="0.3" strokeDasharray="3 3" animate={{ x2: [170, 175, 170], y2: [120, 125, 120], strokeOpacity: [0.2, 0.5, 0.2] }} transition={{ repeat: Infinity, duration: 3.5, ease: 'easeInOut' }} />
                        {/* Similarity scores */}
                        <text x="145" y="68" fill="#10b981" fontSize="6" fontWeight="800">94.8%</text>
                        <text x="70" y="58" fill="#06b6d4" fontSize="6" fontWeight="800">89.2%</text>
                        <text x="145" y="108" fill="#f59e0b" fontSize="6" fontWeight="800">87.5%</text>
                      </svg>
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
                    <div className="bg-[#0b0d10] border border-white/5 rounded-2xl p-4 relative overflow-hidden min-h-[160px]">
                      <div className="absolute top-0 left-0 w-16 h-16 bg-purple-500/5 rounded-full blur-[25px] pointer-events-none" />
                      <svg viewBox="0 0 240 140" className="w-full h-auto" fill="none">
                        {/* Animated network links */}
                        <motion.line x1="60" y1="50" x2="120" y2="30" stroke="#6366f1" strokeWidth="1" strokeOpacity="0.4" strokeDasharray="4 3" animate={{ strokeDashoffset: [0, -14] }} transition={{ repeat: Infinity, duration: 2, ease: 'linear' }} />
                        <motion.line x1="120" y1="30" x2="180" y2="60" stroke="#06b6d4" strokeWidth="1" strokeOpacity="0.4" strokeDasharray="4 3" animate={{ strokeDashoffset: [0, 14] }} transition={{ repeat: Infinity, duration: 2.5, ease: 'linear' }} />
                        <motion.line x1="60" y1="50" x2="100" y2="100" stroke="#10b981" strokeWidth="1" strokeOpacity="0.4" strokeDasharray="3 4" animate={{ strokeDashoffset: [0, -12] }} transition={{ repeat: Infinity, duration: 3, ease: 'linear' }} />
                        <motion.line x1="100" y1="100" x2="180" y2="60" stroke="#ec4899" strokeWidth="1" strokeOpacity="0.3" strokeDasharray="3 3" animate={{ strokeDashoffset: [0, 12] }} transition={{ repeat: Infinity, duration: 2, ease: 'linear' }} />
                        <motion.line x1="180" y1="60" x2="160" y2="110" stroke="#f59e0b" strokeWidth="1" strokeOpacity="0.3" strokeDasharray="4 3" animate={{ strokeDashoffset: [0, -10] }} transition={{ repeat: Infinity, duration: 2.5, ease: 'linear' }} />
                        <motion.line x1="100" y1="100" x2="160" y2="110" stroke="#8b5cf6" strokeWidth="1" strokeOpacity="0.3" strokeDasharray="3 3" animate={{ strokeDashoffset: [0, 10] }} transition={{ repeat: Infinity, duration: 3.5, ease: 'linear' }} />
                        {/* Nodes */}
                        <motion.circle cx="60" cy="50" r="8" fill="#3b82f6" fillOpacity="0.7" stroke="#60a5fa" strokeWidth="1" animate={{ r: [8, 9.5, 8] }} transition={{ repeat: Infinity, duration: 2.5 }} />
                        <text x="60" y="53" fill="#fff" fontSize="5" fontWeight="800" textAnchor="middle">DRUG</text>
                        <motion.circle cx="120" cy="30" r="7" fill="#8b5cf6" fillOpacity="0.7" stroke="#a78bfa" strokeWidth="1" animate={{ r: [7, 8, 7] }} transition={{ repeat: Infinity, duration: 3, delay: 0.5 }} />
                        <text x="120" y="33" fill="#fff" fontSize="4.5" fontWeight="800" textAnchor="middle">TGT</text>
                        <motion.circle cx="180" cy="60" r="7" fill="#ec4899" fillOpacity="0.7" stroke="#f472b6" strokeWidth="1" animate={{ r: [7, 8.5, 7] }} transition={{ repeat: Infinity, duration: 2 }} />
                        <text x="180" y="63" fill="#fff" fontSize="4.5" fontWeight="800" textAnchor="middle">PTW</text>
                        <motion.circle cx="100" cy="100" r="6" fill="#10b981" fillOpacity="0.7" stroke="#34d399" strokeWidth="1" animate={{ r: [6, 7, 6] }} transition={{ repeat: Infinity, duration: 2.8 }} />
                        <text x="100" y="103" fill="#fff" fontSize="4.5" fontWeight="800" textAnchor="middle">SIG</text>
                        <motion.circle cx="160" cy="110" r="7" fill="#f59e0b" fillOpacity="0.7" stroke="#fbbf24" strokeWidth="1" animate={{ r: [7, 8, 7] }} transition={{ repeat: Infinity, duration: 3.2 }} />
                        <text x="160" y="113" fill="#fff" fontSize="4.5" fontWeight="800" textAnchor="middle">IND</text>
                        {/* Travelling data packets */}
                        <motion.circle r="2" fill="#06b6d4" animate={{ cx: [60, 90, 120], cy: [50, 40, 30], opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }} />
                        <motion.circle r="2" fill="#ec4899" animate={{ cx: [120, 150, 180], cy: [30, 45, 60], opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 2.5, delay: 0.8, ease: 'easeInOut' }} />
                      </svg>
                      <div className="flex justify-center gap-4 text-[9px] font-black uppercase tracking-wider text-slate-500 mt-1">
                        <span>5 Nodes</span><span>•</span><span>6 Active Links</span><span>•</span><span className="text-brand">PHYSICS ACTIVE</span>
                      </div>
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
                    <div className="bg-[#0b0d10] p-6 rounded-2xl border border-white/5 space-y-3 flex flex-col justify-between relative overflow-hidden">
                      <div className="absolute bottom-0 right-0 w-20 h-20 bg-emerald-400/5 rounded-full blur-[30px] pointer-events-none" />
                      <div className="text-[10px] bg-brand/15 text-brand border border-brand/25 px-2.5 py-1 rounded font-black w-fit uppercase">Causal Audit Verdict</div>
                      <div className="flex items-center gap-2 font-mono text-sm text-slate-300 mt-2">
                        <motion.span className="bg-rose-500/15 text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded text-xs font-black" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }}>−1</motion.span>
                        <motion.span className="text-slate-500" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>×</motion.span>
                        <motion.span className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded text-xs font-black" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.6 }}>+1</motion.span>
                        <motion.span className="text-slate-500" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}>×</motion.span>
                        <motion.span className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded text-xs font-black" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.0 }}>+1</motion.span>
                        <motion.span className="text-slate-500" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }}>=</motion.span>
                        <motion.span className="bg-brand/15 text-brand border border-brand/25 px-2.5 py-0.5 rounded text-xs font-black" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: [1, 1.15, 1] }} transition={{ delay: 1.4, scale: { repeat: Infinity, duration: 2 } }}>−1</motion.span>
                      </div>
                      <motion.div className="flex items-center gap-2 mt-2" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.6 }}>
                        <motion.div className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center" animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 2 }}>
                          <Check size={12} className="text-emerald-400" />
                        </motion.div>
                        <span className="text-xs font-black text-emerald-400 uppercase tracking-wider">Therapeutically Consistent</span>
                      </motion.div>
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
                    <div className="bg-[#0b0d10] p-5 rounded-2xl border border-white/5 relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-20 h-20 bg-rose-500/5 rounded-full blur-[30px] pointer-events-none" />
                      <svg viewBox="0 0 180 180" className="w-full max-w-[180px] mx-auto h-auto" fill="none">
                        {/* Radar grid rings */}
                        <circle cx="90" cy="90" r="70" stroke="#334155" strokeWidth="0.5" fill="none" />
                        <circle cx="90" cy="90" r="50" stroke="#334155" strokeWidth="0.4" fill="none" />
                        <circle cx="90" cy="90" r="30" stroke="#334155" strokeWidth="0.3" fill="none" />
                        {/* Cross hairs */}
                        <line x1="90" y1="15" x2="90" y2="165" stroke="#334155" strokeWidth="0.3" />
                        <line x1="15" y1="90" x2="165" y2="90" stroke="#334155" strokeWidth="0.3" />
                        {/* Sweeping beam */}
                        <motion.line x1="90" y1="90" stroke="#10b981" strokeWidth="1.5" strokeOpacity="0.6" animate={{ x2: [90, 160, 90, 20, 90], y2: [20, 90, 160, 90, 20] }} transition={{ repeat: Infinity, duration: 4, ease: 'linear' }} />
                        {/* Contradiction hotspots */}
                        <motion.circle cx="55" cy="45" r="5" fill="#ef4444" fillOpacity="0.6" animate={{ r: [4, 6, 4], fillOpacity: [0.4, 0.8, 0.4] }} transition={{ repeat: Infinity, duration: 2 }} />
                        <motion.circle cx="130" cy="70" r="4" fill="#f59e0b" fillOpacity="0.5" animate={{ r: [3, 5, 3], fillOpacity: [0.3, 0.7, 0.3] }} transition={{ repeat: Infinity, duration: 2.5, delay: 0.5 }} />
                        <motion.circle cx="75" cy="120" r="3" fill="#ef4444" fillOpacity="0.4" animate={{ r: [2.5, 4, 2.5], fillOpacity: [0.3, 0.6, 0.3] }} transition={{ repeat: Infinity, duration: 1.8, delay: 1 }} />
                      </svg>
                      <div className="flex items-center justify-center gap-2 text-rose-400 text-[10px] font-black uppercase mt-1">
                        <AlertTriangle size={12} />
                        <span>3 Hotspots • Index: 0.74</span>
                      </div>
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
                    <div className="bg-[#0b0d10] p-5 rounded-2xl border border-white/5 space-y-2.5 relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-16 h-16 bg-brand/5 rounded-full blur-[25px] pointer-events-none" />
                      <div className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wider">Research Workspace Stack</div>
                      {[{ name: 'Metformin_Oncology', items: 3, color: 'border-brand/30 bg-brand/5' }, { name: 'Aspirin_CVD_Study', items: 5, color: 'border-cyan-400/30 bg-cyan-400/5' }, { name: 'Rapamycin_Aging', items: 2, color: 'border-emerald-400/30 bg-emerald-400/5' }].map((folder, i) => (
                        <motion.div
                          key={i}
                          className={`p-3 border rounded-lg flex items-center justify-between ${folder.color} cursor-pointer`}
                          initial={{ opacity: 0, x: -15 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.15 }}
                          whileHover={{ x: 4, borderColor: 'rgba(99,102,241,0.5)' }}
                        >
                          <span className="font-semibold text-slate-200 text-xs">📁 {folder.name}</span>
                          <span className="text-[9px] text-brand uppercase font-black">{folder.items} items</span>
                        </motion.div>
                      ))}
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
                    <div className="bg-[#0b0d10] p-5 rounded-2xl border border-white/5 flex flex-col justify-between relative overflow-hidden">
                      <div className="absolute top-0 left-0 w-20 h-20 bg-brand/5 rounded-full blur-[30px] pointer-events-none" />
                      <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-wider">Document Assembly</span>
                      <div className="mt-3 space-y-1.5">
                        {['Title: Metformin Repurposing Dossier', 'Fisher p-value: 1.20×10⁻⁴', 'Network Z-score: -2.14', 'Reversal Index: 81.0%', 'Citations: 12 PubMed refs'].map((line, i) => (
                          <motion.div
                            key={i}
                            className="flex items-center gap-2 font-mono text-[10px] text-slate-400"
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.12 }}
                          >
                            <motion.div className="w-1.5 h-1.5 rounded-full bg-brand" animate={{ scale: [1, 1.5, 1] }} transition={{ repeat: Infinity, duration: 1.5, delay: i * 0.2 }} />
                            <span>{line}</span>
                          </motion.div>
                        ))}
                      </div>
                      <motion.div className="h-0.5 bg-gradient-to-r from-brand via-cyan-400 to-emerald-400 rounded-full mt-3" initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 2, delay: 0.6 }} />
                      <div className="flex flex-wrap gap-2 mt-3">
                        <motion.button className="bg-brand text-slate-900 px-3.5 py-2 rounded-lg text-[10px] font-black uppercase cursor-pointer flex items-center gap-1.5 shadow-md" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                          <FileText size={11} /> Nature PDF
                        </motion.button>
                        <motion.button className="bg-white/5 border border-white/8 text-slate-300 px-3.5 py-2 rounded-lg text-[10px] font-black uppercase cursor-pointer flex items-center gap-1.5" whileHover={{ scale: 1.05, borderColor: 'rgba(99,102,241,0.4)' }} whileTap={{ scale: 0.95 }}>
                          <FileCode size={11} /> BibTeX
                        </motion.button>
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
            Platform Capabilities
          </span>
          <h2 className="text-4xl sm:text-5xl font-black text-white uppercase tracking-tight mt-6">
            Advanced Bioinformatics Features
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
              <motion.div 
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.5, delay: idx * 0.06 }}
                whileHover={{ y: -6, borderColor: 'rgba(99,102,241,0.4)' }}
                className="bg-slate-950/60 border border-white/5 p-8 rounded-2xl transition-all flex flex-col justify-between group shadow-xl relative overflow-hidden"
              >
                {/* Glassmorphic hover glow */}
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" style={{ background: 'radial-gradient(circle at 50% 0%, rgba(99,102,241,0.08) 0%, transparent 70%)' }} />
                <div>
                  <motion.div 
                    className={`p-4 rounded-xl border w-fit ${f.color} mb-6`}
                    whileHover={{ scale: 1.1, rotate: 3 }}
                    transition={{ type: 'spring', stiffness: 300 }}
                  >
                    <Icon size={22} />
                  </motion.div>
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

                {/* Bottom gradient line */}
                <motion.div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-brand/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* ── SECTION 4: 8-STEP SCIENTIFIC TIMELINE SHOWCASE ─────────────────────────── */}
      <section id="workflow" className="relative z-10 w-full bg-[#0b0d10]/40 border-y border-white/5 py-28 select-none">
        <div className="max-w-7xl mx-auto px-6">
          
          <div className="text-center pb-20">
            <span className="bg-brand/10 text-brand px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest border border-brand/20">
              Interactive Scientific Pipeline
            </span>
            <h2 className="text-4xl sm:text-5xl font-black text-white uppercase tracking-tight mt-6">
              8-Step Automated Discovery Pipeline
            </h2>
            <p className="text-slate-400 text-base sm:text-lg mt-3 max-w-3xl mx-auto leading-relaxed">
              Explore the end-to-end scientific translation protocol of the Explainable Biomedical Discovery Operating System.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 gap-4 max-w-7xl mx-auto relative">
            {/* Horizontal flow connector line (desktop only) */}
            <div className="absolute top-[45px] left-[5%] right-[5%] h-[2px] bg-gradient-to-r from-brand/0 via-brand/25 to-brand/0 hidden xl:block pointer-events-none z-0">
              <motion.div className="h-full w-24 bg-gradient-to-r from-transparent via-cyan-400 to-transparent rounded-full" animate={{ x: [0, 950, 0] }} transition={{ repeat: Infinity, duration: 10, ease: 'linear' }} />
            </div>
            {[
              { step: '01', title: 'Literature Ingestion', desc: 'Global automated harvesting of PubMed & bioRxiv papers.', accent: 'from-brand to-cyan-400' },
              { step: '02', title: 'Entity Normalization', desc: 'Unified mapping of targets, drugs, and indications via UMLS/NCBI.', accent: 'from-cyan-400 to-teal-400' },
              { step: '03', title: 'Pathway Extraction', desc: 'BioNLP scraping of signed causality relations and molecular edges.', accent: 'from-teal-400 to-emerald-400' },
              { step: '04', title: 'Transcriptomic Reversal', desc: 'Signature reversal score mappings comparing LINCS with RNA-seq.', accent: 'from-emerald-400 to-amber-400' },
              { step: '05', title: 'Semantic search', desc: 'SciBERT vector similarity lookup with shared concepts.', accent: 'from-amber-400 to-purple-400' },
              { step: '06', title: 'Graph Reasoning', desc: 'Causal Neo4j signal propagation and drug target hub analysis.', accent: 'from-purple-400 to-pink-400' },
              { step: '07', title: 'Hypothesis Gen', desc: 'AI synthesis of publication-ready Nature Reviews summaries.', accent: 'from-pink-400 to-rose-400' },
              { step: '08', title: 'Publication Export', desc: 'High-res Nature figures and APA/Vancouver formatted PDF reports.', accent: 'from-rose-400 to-brand' }
            ].map((w, idx) => (
              <motion.div
                key={w.step}
                initial={{ opacity: 0, y: 25 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-30px' }}
                transition={{ duration: 0.4, delay: idx * 0.08 }}
                whileHover={{ y: -6, borderColor: 'rgba(99,102,241,0.45)' }}
                className="bg-slate-950/85 border border-white/5 p-5 rounded-2xl flex flex-col justify-between shadow-md relative z-10 group overflow-hidden min-h-[220px]"
              >
                {/* Top gradient accent */}
                <div className={`absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r ${w.accent} opacity-0 group-hover:opacity-100 transition-opacity duration-300`} />
                <motion.div 
                  className="text-slate-700 text-2xl font-black group-hover:text-brand transition-colors"
                  animate={{ opacity: [0.4, 0.7, 0.4] }}
                  transition={{ repeat: Infinity, duration: 3, delay: idx * 0.4 }}
                >
                  {w.step}
                </motion.div>
                <div className="mt-4 flex-grow">
                  <h4 className="text-xs font-black text-slate-200 uppercase tracking-wider group-hover:text-white transition-colors leading-tight">{w.title}</h4>
                  <p className="text-[11px] text-slate-400 font-semibold mt-2 leading-relaxed">{w.desc}</p>
                </div>
                {/* Connector dot */}
                <motion.div
                  className="w-2.5 h-2.5 rounded-full bg-brand/30 border border-brand/40 absolute -top-1.2 left-1/2 -translate-x-1/2 hidden xl:block"
                  animate={{ scale: [1, 1.4, 1], borderColor: ['rgba(99,102,241,0.4)', 'rgba(99,102,241,0.8)', 'rgba(99,102,241,0.4)'] }}
                  transition={{ repeat: Infinity, duration: 2, delay: idx * 0.3 }}
                />
              </motion.div>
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
                <div className="bg-[#0b0d10] border border-white/5 rounded-2xl p-4 relative overflow-hidden">
                  <svg viewBox="0 0 500 200" className="w-full h-auto" fill="none">
                    {/* Network links */}
                    <motion.line x1="80" y1="100" x2="180" y2="50" stroke="#6366f1" strokeWidth="1.2" strokeOpacity="0.4" strokeDasharray="5 3" animate={{ strokeDashoffset: [0, -16] }} transition={{ repeat: Infinity, duration: 3, ease: 'linear' }} />
                    <motion.line x1="80" y1="100" x2="160" y2="160" stroke="#10b981" strokeWidth="1.2" strokeOpacity="0.4" strokeDasharray="5 3" animate={{ strokeDashoffset: [0, 16] }} transition={{ repeat: Infinity, duration: 3.5, ease: 'linear' }} />
                    <motion.line x1="180" y1="50" x2="300" y2="80" stroke="#06b6d4" strokeWidth="1.5" strokeOpacity="0.5" strokeDasharray="4 4" animate={{ strokeDashoffset: [0, -12] }} transition={{ repeat: Infinity, duration: 2.5, ease: 'linear' }} />
                    <motion.line x1="160" y1="160" x2="300" y2="80" stroke="#ec4899" strokeWidth="1" strokeOpacity="0.35" strokeDasharray="4 4" animate={{ strokeDashoffset: [0, 12] }} transition={{ repeat: Infinity, duration: 4, ease: 'linear' }} />
                    <motion.line x1="300" y1="80" x2="400" y2="50" stroke="#f59e0b" strokeWidth="1.2" strokeOpacity="0.4" strokeDasharray="5 3" animate={{ strokeDashoffset: [0, -14] }} transition={{ repeat: Infinity, duration: 3, ease: 'linear' }} />
                    <motion.line x1="300" y1="80" x2="420" y2="150" stroke="#8b5cf6" strokeWidth="1" strokeOpacity="0.35" strokeDasharray="4 3" animate={{ strokeDashoffset: [0, 10] }} transition={{ repeat: Infinity, duration: 3.5, ease: 'linear' }} />
                    <motion.line x1="180" y1="50" x2="160" y2="160" stroke="#334155" strokeWidth="0.8" strokeOpacity="0.3" strokeDasharray="3 5" animate={{ strokeDashoffset: [0, -10] }} transition={{ repeat: Infinity, duration: 5, ease: 'linear' }} />
                    <motion.line x1="400" y1="50" x2="420" y2="150" stroke="#334155" strokeWidth="0.8" strokeOpacity="0.3" strokeDasharray="3 5" animate={{ strokeDashoffset: [0, 10] }} transition={{ repeat: Infinity, duration: 4.5, ease: 'linear' }} />
                    {/* Nodes */}
                    <motion.circle cx="80" cy="100" r="14" fill="#3b82f6" fillOpacity="0.7" stroke="#60a5fa" strokeWidth="1.5" animate={{ r: [14, 16, 14] }} transition={{ repeat: Infinity, duration: 3 }} />
                    <text x="80" y="104" fill="#fff" fontSize="7" fontWeight="800" textAnchor="middle">DRUG</text>
                    <motion.circle cx="180" cy="50" r="11" fill="#8b5cf6" fillOpacity="0.7" stroke="#a78bfa" strokeWidth="1" animate={{ r: [11, 12.5, 11] }} transition={{ repeat: Infinity, duration: 2.5, delay: 0.3 }} />
                    <text x="180" y="53" fill="#fff" fontSize="6" fontWeight="800" textAnchor="middle">PRKAA1</text>
                    <motion.circle cx="160" cy="160" r="11" fill="#8b5cf6" fillOpacity="0.7" stroke="#a78bfa" strokeWidth="1" animate={{ r: [11, 12.5, 11] }} transition={{ repeat: Infinity, duration: 3, delay: 0.6 }} />
                    <text x="160" y="163" fill="#fff" fontSize="6" fontWeight="800" textAnchor="middle">SIRT1</text>
                    <motion.circle cx="300" cy="80" r="13" fill="#ec4899" fillOpacity="0.7" stroke="#f472b6" strokeWidth="1.5" animate={{ r: [13, 14.5, 13] }} transition={{ repeat: Infinity, duration: 3.5 }} />
                    <text x="300" y="78" fill="#fff" fontSize="5.5" fontWeight="800" textAnchor="middle">AMPK</text>
                    <text x="300" y="86" fill="#fff" fontSize="4.5" fontWeight="600" textAnchor="middle">PATHWAY</text>
                    <motion.circle cx="400" cy="50" r="12" fill="#f59e0b" fillOpacity="0.7" stroke="#fbbf24" strokeWidth="1" animate={{ r: [12, 13, 12] }} transition={{ repeat: Infinity, duration: 2.8 }} />
                    <text x="400" y="53" fill="#fff" fontSize="5.5" fontWeight="800" textAnchor="middle">DIABETES</text>
                    <motion.circle cx="420" cy="150" r="11" fill="#10b981" fillOpacity="0.7" stroke="#34d399" strokeWidth="1" animate={{ r: [11, 12, 11] }} transition={{ repeat: Infinity, duration: 3.2 }} />
                    <text x="420" y="153" fill="#fff" fontSize="5.5" fontWeight="800" textAnchor="middle">ONCOLOGY</text>
                    {/* Travelling signal packets */}
                    <motion.circle r="3" fill="#06b6d4" animate={{ cx: [80, 130, 180], cy: [100, 75, 50], opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }} />
                    <motion.circle r="2.5" fill="#10b981" animate={{ cx: [80, 120, 160], cy: [100, 130, 160], opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 2.5, delay: 0.6, ease: 'easeInOut' }} />
                    <motion.circle r="3" fill="#ec4899" animate={{ cx: [180, 240, 300], cy: [50, 65, 80], opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 2, delay: 1.2, ease: 'easeInOut' }} />
                    <motion.circle r="2.5" fill="#f59e0b" animate={{ cx: [300, 350, 400], cy: [80, 65, 50], opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 2.5, delay: 1.8, ease: 'easeInOut' }} />
                  </svg>
                  <div className="flex justify-center gap-5 text-[10px] font-black uppercase tracking-wider text-slate-500 mt-2">
                    <span>6 Nodes</span><span>•</span><span>8 Active Links</span><span>•</span><span className="text-brand">PHYSICS ENGINE ACTIVE</span>
                  </div>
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

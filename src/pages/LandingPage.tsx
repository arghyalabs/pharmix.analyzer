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
  FileCode 
} from 'lucide-react';

export default function LandingPage() {
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activeDemo, setActiveDemo] = useState<'repurpose' | 'transcript' | 'graph' | 'hypothesis'>('repurpose');

  // Background particle mesh animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const particles: Array<{ x: number; y: number; vx: number; vy: number; radius: number }> = [];
    const count = 40;

    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        radius: Math.random() * 2 + 1,
      });
    }

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const animate = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = 'rgba(99, 102, 241, 0.05)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.02)';

      // Draw mesh grids
      const step = 60;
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

      // Draw moving nodes
      particles.forEach((p, idx) => {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = idx % 2 === 0 ? 'rgba(99, 102, 241, 0.15)' : 'rgba(16, 185, 129, 0.15)';
        ctx.fill();

        // Connect close lines
        particles.forEach((p2) => {
          const dx = p.x - p2.x;
          const dy = p.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 120) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = `rgba(255, 255, 255, ${0.03 * (1 - dist / 120)})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        });
      });

      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#07090c] text-slate-100 flex flex-col relative overflow-x-hidden select-none font-sans scroll-smooth">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 pointer-events-none" />

      {/* Decorative Atmospheric Glow Blobs */}
      <div className="absolute top-[-10%] left-[10%] w-[600px] h-[600px] rounded-full bg-indigo-500/5 blur-[150px] pointer-events-none z-0" />
      <div className="absolute bottom-[-10%] right-[10%] w-[600px] h-[600px] rounded-full bg-emerald-500/5 blur-[150px] pointer-events-none z-0" />
      <div className="absolute top-[40%] right-[20%] w-[500px] h-[500px] rounded-full bg-cyan-500/5 blur-[130px] pointer-events-none z-0" />

      {/* ── STICKY NAVBAR ──────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 w-full bg-[#07090c]/70 backdrop-blur-xl border-b border-white/5 transition-all">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-brand/10 p-2 rounded-xl text-brand border border-brand/20 shadow-[0_0_10px_rgba(99,102,241,0.2)]">
              <Activity size={18} className="animate-pulse" />
            </div>
            <span className="font-extrabold tracking-tight text-sm text-white">
              Pharmix<span className="text-slate-500 font-normal">.Analyzer</span>
            </span>
          </div>

          {/* Nav Anchors */}
          <nav className="hidden md:flex items-center gap-8 text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#workflow" className="hover:text-white transition-colors">Workflow</a>
            <a href="#demo" className="hover:text-white transition-colors">Interactive Demo</a>
            <a href="#difference" className="hover:text-white transition-colors">Why Pharmix</a>
            <a href="#usecases" className="hover:text-white transition-colors">Use Cases</a>
            <a href="#architecture" className="hover:text-white transition-colors">Architecture</a>
          </nav>

          <button
            onClick={() => navigate('/dashboard')}
            className="px-4.5 py-2 border border-brand/20 hover:border-brand/40 text-brand rounded-xl bg-brand/5 hover:bg-brand/10 transition-all text-[10px] font-black uppercase tracking-wider cursor-pointer shadow-[0_0_15px_rgba(99,102,241,0.05)]"
          >
            Launch Workspace
          </button>
        </div>
      </header>

      {/* ── SECTION 1: HERO SECTION ────────────────────────────────────────────── */}
      <section className="relative z-10 w-full max-w-7xl mx-auto px-6 pt-16 pb-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        
        {/* Hero Left Block (7/12) */}
        <div className="lg:col-span-7 space-y-6 text-left">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/5 border border-brand/20 text-brand text-[9px] font-black uppercase tracking-widest"
          >
            <Terminal size={11} className="animate-pulse" />
            <span>Biomedical Intelligence Operating System v2.0</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl sm:text-5.5xl font-black tracking-tight text-white leading-tight uppercase"
          >
            AI-Powered Biomedical <br />
            <span className="bg-gradient-to-r from-brand via-cyan-400 to-emerald-400 bg-clip-text text-transparent drop-shadow-[0_0_30px_rgba(99,102,241,0.2)] animate-pulse">
              Intelligence Platform
            </span> <br />
            for Drug Repurposing
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-slate-400 text-xs sm:text-[13px] max-w-xl leading-relaxed font-semibold"
          >
            Discover hidden therapeutic opportunities through molecular targets, pathways, transcriptomic reversal analysis, semantic literature intelligence, and explainable biomedical reasoning.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-wrap gap-4 pt-4"
          >
            <button
              onClick={() => navigate('/dashboard')}
              className="group px-6 py-3.5 rounded-xl bg-brand hover:bg-brand-light text-slate-900 text-[10px] font-black uppercase tracking-widest transition-all cursor-pointer shadow-lg shadow-brand/20 flex items-center gap-2"
            >
              Launch Workspace
              <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform text-slate-900" />
            </button>
            
            <a
              href="#demo"
              className="px-6 py-3.5 border border-white/5 hover:border-white/15 rounded-xl bg-white/[0.01] hover:bg-white/5 transition-all text-[10px] font-black uppercase tracking-widest text-slate-300 flex items-center gap-1.5"
            >
              Explore Demo
            </a>
            
            <a
              href="#architecture"
              className="px-6 py-3.5 text-slate-500 hover:text-slate-300 text-[10px] font-black uppercase tracking-widest transition-colors flex items-center gap-1.5"
            >
              View Architecture Blueprint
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
            className="w-full bg-slate-950/60 border border-white/5 p-6 rounded-3xl backdrop-blur-md shadow-2xl flex items-center justify-center relative"
          >
            <svg className="w-full h-full max-w-[380px]" viewBox="0 0 400 400" fill="none">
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
              <text x="50" y="180" fill="#cbd5e1" fontSize="7.5" fontWeight="black" textAnchor="middle">DRUG</text>

              {/* Targets */}
              <motion.circle cx="150" cy="80" r="10" fill="#8b5cf6" stroke="#07090c" strokeWidth="2" whileHover={{ scale: 1.15 }} />
              <text x="150" y="62" fill="#cbd5e1" fontSize="7.5" fontWeight="black" textAnchor="middle">PRKAA1 (TARGET)</text>

              <motion.circle cx="120" cy="250" r="10" fill="#8b5cf6" stroke="#07090c" strokeWidth="2" whileHover={{ scale: 1.15 }} />
              <text x="120" y="272" fill="#cbd5e1" fontSize="7.5" fontWeight="black" textAnchor="middle">SIRT1 (TARGET)</text>

              {/* Pathway */}
              <motion.circle cx="250" cy="150" r="12" fill="#ec4899" stroke="#07090c" strokeWidth="2.5" whileHover={{ scale: 1.15 }} />
              <text x="250" y="174" fill="#cbd5e1" fontSize="7.5" fontWeight="black" textAnchor="middle">AMPK PATHWAY</text>

              {/* Indication */}
              <motion.circle cx="350" cy="120" r="14" fill="#f59e0b" stroke="#07090c" strokeWidth="2.5" whileHover={{ scale: 1.15 }} />
              <text x="350" y="148" fill="#cbd5e1" fontSize="7.5" fontWeight="black" textAnchor="middle">ONCOLOGY</text>

              <motion.circle cx="320" cy="280" r="14" fill="#10b981" stroke="#07090c" strokeWidth="2.5" whileHover={{ scale: 1.15 }} />
              <text x="320" y="308" fill="#cbd5e1" fontSize="7.5" fontWeight="black" textAnchor="middle">DIABETES</text>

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

      {/* ── SECTION 2: WHAT PHARMIX DOES ───────────────────────────────────────── */}
      <section className="relative z-10 w-full bg-[#0b0d10]/40 border-y border-white/5 py-24 select-none">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <span className="bg-brand/10 text-brand px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-widest border border-brand/20">
            Systems Pharmacology Core
          </span>
          <h2 className="text-2xl font-black text-white uppercase tracking-tight mt-3">
            What Pharmix.Analyzer Does
          </h2>
          <p className="text-slate-400 text-xs mt-1.5 max-w-xl mx-auto leading-relaxed">
            Pharmix.Analyzer transforms fragmented biomedical data into explainable therapeutic intelligence.
          </p>

          {/* Stepper Pipeline Flow */}
          <div className="grid grid-cols-2 md:grid-cols-7 gap-4 max-w-5xl mx-auto mt-12 relative">
            {[
              { id: '1', label: 'Drug', desc: 'Ligand inputs' },
              { id: '2', label: 'Targets', desc: 'Protein overlap' },
              { id: '3', label: 'Pathways', desc: 'Cascade tracing' },
              { id: '4', label: 'Transcriptomics', desc: 'Reversal score' },
              { id: '5', label: 'Diseases', desc: 'Indication links' },
              { id: '6', label: 'Clinical Evidence', desc: 'Trial metrics' },
              { id: '7', label: 'Hypothesis', desc: 'Dossier export' }
            ].map((s, idx) => (
              <div key={s.id} className="bg-slate-950/60 border border-white/5 p-4 rounded-2xl flex flex-col items-center hover:border-brand/20 transition-all select-none">
                <span className="w-7 h-7 rounded-full bg-brand/10 border border-brand/20 flex items-center justify-center text-[10px] font-black text-brand mb-3">
                  {s.id}
                </span>
                <span className="text-[11px] font-black text-slate-200 uppercase">{s.label}</span>
                <span className="text-[8px] text-slate-500 font-bold uppercase mt-1 text-center">{s.desc}</span>
              </div>
            ))}
          </div>

          {/* Explanatory blocks */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto mt-10 text-left">
            <div className="bg-[#0b0d10]/40 border border-white/5 p-5 rounded-2xl">
              <span className="text-[9px] bg-brand/10 border border-brand/20 text-brand px-2 py-0.5 rounded font-black uppercase">Molecular Tracing</span>
              <h4 className="text-xs font-black text-slate-200 mt-2 uppercase">Target & Pathway Discovery</h4>
              <p className="text-[10px] text-slate-400 mt-1 leading-relaxed font-semibold">
                Trace direct physical target proteins and cellular downstream pathway signaling cascades to establish mechanical binding maps without missing key feedback nodes.
              </p>
            </div>
            
            <div className="bg-[#0b0d10]/40 border border-white/5 p-5 rounded-2xl">
              <span className="text-[9px] bg-purple-500/10 border border-purple-500/20 text-purple-400 px-2 py-0.5 rounded font-black uppercase">Expression Reversal</span>
              <h4 className="text-xs font-black text-slate-200 mt-2 uppercase">Transcriptomic Consensus</h4>
              <p className="text-[10px] text-slate-400 mt-1 leading-relaxed font-semibold">
                Calculate signature reversing scores based on L1000 and GEO databases, detecting which compounds actively counteract disease-associated gene expression patterns.
              </p>
            </div>

            <div className="bg-[#0b0d10]/40 border border-white/5 p-5 rounded-2xl">
              <span className="text-[9px] bg-amber-500/10 border border-amber-500/20 text-amber-400 px-2 py-0.5 rounded font-black uppercase">Semantic Mining</span>
              <h4 className="text-xs font-black text-slate-200 mt-2 uppercase">Evidence Synthesis Engine</h4>
              <p className="text-[10px] text-slate-400 mt-1 leading-relaxed font-semibold">
                Verify assertions, map conflict points, and pull publication-ready clinical trial and literature evidence matrices to form highly credible dossiers.
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* ── SECTION 3: FEATURE ECOSYSTEM ───────────────────────────────────────── */}
      <section id="features" className="relative z-10 w-full max-w-7xl mx-auto px-6 py-24 select-none">
        <div className="text-center pb-12">
          <span className="bg-brand/10 text-brand px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-widest border border-brand/20">
            Platform Capabilities
          </span>
          <h2 className="text-2xl font-black text-white uppercase tracking-tight mt-3">
            Premium Feature Ecosystem
          </h2>
          <p className="text-slate-400 text-xs mt-1.5 max-w-xl mx-auto leading-relaxed">
            From molecular pathways to publication-ready research dossiers—all inside a highly synchronized computational pharmacology workbench.
          </p>
        </div>

        {/* Premium feature grid (8 cards) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: Sliders,
              color: 'text-brand bg-brand/5 border-brand/10',
              title: 'Drug Mechanism Analyzer',
              explain: 'Examines target identification pathways and cascade physical connections.',
              output: 'Visual mapping: Drug -> Protein -> Pathway -> Disease.',
              benefit: 'Deep mechanical drug-target signaling understandings.'
            },
            {
              icon: Award,
              color: 'text-cyan-400 bg-cyan-400/5 border-cyan-400/10',
              title: 'Repurpose Explorer',
              explain: 'Multi-factor composite scoring combining target overlaps, pathway similarities and contradictions.',
              output: 'Cumulative score metrics grid and confidence level indicators.',
              benefit: 'Identify and validate high-confidence candidate molecules.'
            },
            {
              icon: Layers,
              color: 'text-emerald-400 bg-emerald-400/5 border-emerald-400/10',
              title: 'Transcriptomics Laboratory',
              explain: 'Integrates LINCS L1000 and GEO disease signatures to calculate expression reversals.',
              output: 'Up/Down gene lists and visual expression reversal matrices.',
              benefit: 'Strong expression-based systems pharmacology verification.'
            },
            {
              icon: Compass,
              color: 'text-amber-400 bg-amber-400/5 border-amber-400/10',
              title: 'Semantic Vector Search',
              explain: 'Transformer-based embeddings models capturing hidden disease-target relations.',
              output: 'Semantic papers citation lists and concept closeness indices.',
              benefit: 'Discover latent therapeutic links before they publish.'
            },
            {
              icon: ShieldAlert,
              color: 'text-rose-400 bg-rose-400/5 border-rose-400/10',
              title: 'Explainable Hypothesis Engine',
              explain: 'Zero-hallucination evidence assembler highlighting literature contradictions.',
              output: 'Contradiction conflict score layers and clinical timelines.',
              benefit: 'Absolute transparency over empirical data sources.'
            },
            {
              icon: GitBranch,
              color: 'text-purple-400 bg-purple-400/5 border-purple-400/10',
              title: 'Interactive Force Graph',
              explain: 'Immersive, physics-driven Neo4j visualization tracing modulated pathway flows.',
              output: 'Dynamic node filtering, zoom levels, and layout adjustments.',
              benefit: 'Immersive tracking of cellular network connectivity.'
            },
            {
              icon: Bookmark,
              color: 'text-indigo-400 bg-indigo-400/5 border-indigo-400/10',
              title: 'Collaborative Workspaces',
              explain: 'Save custom entities, annotate network connections, and organize folders.',
              output: 'Dossier collections and persistence tracking catalogs.',
              benefit: 'Centralized research folder management structures.'
            },
            {
              icon: FileCode,
              color: 'text-pink-400 bg-pink-400/5 border-pink-400/10',
              title: 'Export & Publication Engine',
              explain: 'Format-ready academic exporting including BibTeX, RIS, and high-res SVG networks.',
              output: 'Nature-style summaries and structured assay checklists.',
              benefit: 'Accelerates publication pipelines from days to minutes.'
            }
          ].map((f, idx) => {
            const Icon = f.icon;
            return (
              <div 
                key={idx} 
                className="bg-slate-950/60 border border-white/5 p-5.5 rounded-2xl hover:border-brand/35 transition-all flex flex-col justify-between group shadow-xl"
              >
                <div>
                  <div className={`p-2.5 rounded-xl border w-fit ${f.color} mb-4 group-hover:scale-105 transition-transform`}>
                    <Icon size={16} />
                  </div>
                  <h3 className="text-xs font-black text-slate-100 uppercase tracking-wider mb-2.5 group-hover:text-brand transition-colors">
                    {f.title}
                  </h3>
                  <p className="text-[10px] text-slate-400 leading-relaxed font-semibold">
                    {f.explain}
                  </p>
                </div>

                <div className="mt-5 pt-3.5 border-t border-white/5 space-y-1.5 text-[8.5px] uppercase font-extrabold tracking-wider">
                  <div className="flex justify-between text-slate-500">
                    <span>Expected Output:</span>
                    <span className="text-slate-400 font-bold truncate max-w-[130px]">{f.output.replace('Expected Output:', '')}</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Research Benefit:</span>
                    <span className="text-brand font-bold truncate max-w-[130px]">{f.benefit}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── SECTION 4: HOW RESEARCHERS USE IT ──────────────────────────────────── */}
      <section id="workflow" className="relative z-10 w-full bg-[#0b0d10]/40 border-y border-white/5 py-24 select-none">
        <div className="max-w-7xl mx-auto px-6">
          
          <div className="text-center pb-16">
            <span className="bg-brand/10 text-brand px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-widest border border-brand/20">
              Interactive Workflow
            </span>
            <h2 className="text-2xl font-black text-white uppercase tracking-tight mt-3">
              How Researchers Use It
            </h2>
            <p className="text-slate-400 text-xs mt-1.5 max-w-xl mx-auto leading-relaxed">
              Accelerate your pipeline with an integrated 7-step computational systems pharmacology workflow.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-7 gap-6 max-w-5xl mx-auto relative">
            {[
              { step: '01', title: 'Query Search', desc: 'Input compound' },
              { step: '02', title: 'Target Mappings', desc: 'Trace physical proteins' },
              { step: '03', title: 'Reversal Matrix', desc: 'LINCS L1000 scores' },
              { step: '04', title: 'Semantic Mining', desc: 'Transformer overlays' },
              { step: '05', title: 'Composite Score', desc: 'Confidence limits' },
              { step: '06', title: 'Hypothesis Dossier', desc: 'Uncertainty reviews' },
              { step: '07', title: 'Dossier Export', desc: 'BibTeX/RIS outputs' }
            ].map((w, idx) => (
              <div key={w.step} className="bg-slate-950/80 border border-white/5 p-4.5 rounded-2xl flex flex-col justify-between hover:border-brand/20 transition-all">
                <div className="text-slate-600 text-[18px] font-black">{w.step}</div>
                <div className="mt-4">
                  <h4 className="text-[10px] font-black text-slate-200 uppercase tracking-wider">{w.title}</h4>
                  <p className="text-[8px] text-slate-500 font-bold uppercase mt-1 leading-normal">{w.desc}</p>
                </div>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* ── SECTION 5: WHY THIS PLATFORM IS DIFFERENT ──────────────────────────── */}
      <section id="difference" className="relative z-10 w-full max-w-7xl mx-auto px-6 py-24 select-none">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left info (5/12) */}
          <div className="lg:col-span-5 space-y-5 text-left">
            <span className="bg-brand/10 text-brand px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-widest border border-brand/20">
              Unification Layer
            </span>
            <h2 className="text-2xl font-black text-white uppercase tracking-tight">
              One Unified Workspace. <br />
              Zero Fragmentation.
            </h2>
            <p className="text-slate-400 text-xs leading-relaxed font-semibold">
              Most bioinformatics tools only solve a single layer (e.g. molecular targets, literature indexing, or pathway maps). Pharmix.Analyzer bridges the gap to synchronize molecules, pathways, literature, transcriptomics, indications, and final hypothesis dossiers in one cohesive localhost environment.
            </p>
            <div className="bg-[#0b0d10]/40 border border-white/5 p-4 rounded-xl text-[10.5px] font-semibold text-slate-500 leading-relaxed">
              <Activity className="text-brand shrink-0 inline-block mr-1.5" size={13} />
              Reduces time-to-hypothesis validation from weeks of manual literature curation to minutes.
            </div>
          </div>

          {/* Right Comparison Grid (7/12) */}
          <div className="lg:col-span-7 bg-slate-950/70 border border-white/5 rounded-3xl p-6.5 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-[150px] h-[150px] bg-brand/5 rounded-full blur-[80px]" />
            <h3 className="text-xs font-black text-slate-200 uppercase mb-4.5">Standard Pipeline Comparison</h3>
            
            <div className="space-y-3.5">
              {[
                { label: 'Multi-factor Scoring Grid', ours: true, standard: 'Separate spreadsheets' },
                { label: 'Neo4j Signal Propagation Graph', ours: true, standard: 'Static PDF diagrams' },
                { label: 'LINCS Consensus Reversal', ours: true, standard: 'Manual R script parsing' },
                { label: 'Active PubMed Contradiction Layers', ours: true, standard: 'Manual abstract auditing' },
                { label: 'BibTeX/RIS Citations Dossier Export', ours: true, standard: 'Slow copy-paste lists' }
              ].map((c, idx) => (
                <div key={idx} className="flex items-center justify-between border-b border-white/5 pb-2.5 text-[10px]">
                  <span className="font-extrabold text-slate-300 uppercase tracking-wide">{c.label}</span>
                  <div className="flex gap-4">
                    <span className="text-[9px] bg-slate-900 border border-white/5 text-slate-500 px-2 py-0.5 rounded font-black uppercase max-w-[130px] truncate">{c.standard}</span>
                    <span className="text-[9px] bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded font-black uppercase flex items-center gap-0.5 shrink-0">
                      <Check size={9} /> Integrated
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </section>

      {/* ── SECTION 6: SCIENTIFIC TRUST & VALIDATION ───────────────────────────── */}
      <section className="relative z-10 w-full bg-[#0b0d10]/40 border-y border-white/5 py-24 select-none">
        <div className="max-w-7xl mx-auto px-6 text-center">
          
          <span className="bg-brand/10 text-brand px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-widest border border-brand/20">
            Scientific Rigor
          </span>
          <h2 className="text-2xl font-black text-white uppercase tracking-tight mt-3">
            Biomedical Database Ecosystem
          </h2>
          <p className="text-slate-400 text-xs mt-1.5 max-w-xl mx-auto leading-relaxed">
            Pharmix.Analyzer integrates directly with trusted physical databases to avoid AI hallucination.
          </p>

          {/* Database Grid */}
          <div className="flex flex-wrap items-center justify-center gap-4.5 mt-10">
            {[
              { name: 'PubMed Literature', desc: 'Abstract extraction' },
              { name: 'ChEMBL Database', desc: 'Direct target affinity' },
              { name: 'UniProt Ontology', desc: 'Protein details' },
              { name: 'KEGG / Reactome', desc: 'Pathways signaling' },
              { name: 'OpenTargets Engine', desc: 'Disease relevance' },
              { name: 'GEO expression', desc: 'Expression matrices' },
              { name: 'LINCS L1000 consensus', desc: 'Consensus reversal' }
            ].map((db, idx) => (
              <div 
                key={idx} 
                className="bg-slate-950/60 border border-white/5 px-4.5 py-3.5 rounded-xl hover:border-brand/25 transition-all text-left w-full sm:w-auto"
              >
                <div className="text-[10px] font-black text-slate-200 uppercase">{db.name}</div>
                <div className="text-[8px] text-slate-500 font-bold uppercase mt-0.5">{db.desc}</div>
              </div>
            ))}
          </div>

          <p className="text-slate-500 text-[9.5px] font-extrabold uppercase mt-10">
            Designed for researchers, graduate students, clinicians, and translational scientists.
          </p>

        </div>
      </section>

      {/* ── SECTION 7: INTERACTIVE DEMO SHOWCASE ───────────────────────────────── */}
      <section id="demo" className="relative z-10 w-full max-w-7xl mx-auto px-6 py-24 select-none">
        
        <div className="text-center pb-12">
          <span className="bg-brand/10 text-brand px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-widest border border-brand/20">
            Interactive Workspace Preview
          </span>
          <h2 className="text-2xl font-black text-white uppercase tracking-tight mt-3">
            Interactive Demo Showcase
          </h2>
          <p className="text-slate-400 text-xs mt-1.5 max-w-xl mx-auto leading-relaxed">
            Click through different workspaces to preview live mock calculations and visual features.
          </p>
        </div>

        {/* Demo Switcher buttons */}
        <div className="flex flex-wrap justify-center bg-[#0b0d10] p-1 border border-white/5 rounded-2xl max-w-2xl mx-auto mb-10 text-[9.5px] font-black uppercase tracking-widest">
          {[
            { id: 'repurpose', label: 'Repurpose Explorer' },
            { id: 'transcript', label: 'Transcriptomics Lab' },
            { id: 'graph', label: 'Neo4j D3 Canvas' },
            { id: 'hypothesis', label: 'Hypothesis Engine' }
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveDemo(t.id as any)}
              className={`flex-1 py-3 px-4 rounded-xl cursor-pointer transition-all text-center ${
                activeDemo === t.id 
                  ? 'bg-brand/15 text-brand border border-brand/25 shadow' 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Demo mockup window */}
        <div className="bg-slate-950/80 border border-white/5 rounded-3xl p-6.5 shadow-2xl relative min-h-[350px] flex flex-col justify-between max-w-4xl mx-auto">
          <div className="absolute top-0 right-0 w-[200px] h-[200px] bg-brand/5 rounded-full blur-[100px] pointer-events-none" />
          
          <AnimatePresence mode="wait">
            
            {activeDemo === 'repurpose' && (
              <motion.div
                key="repurpose-demo"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
                  <span className="text-[10px] text-brand font-black uppercase tracking-widest">Workspace A: Candidate Repurposing</span>
                  <span className="text-[8px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-bold">COMPLETED</span>
                </div>
                <h4 className="text-base font-black text-white">METFORMIN ──&gt; COLORECTAL CANCER</h4>
                
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
                  {[
                    { label: 'Composite Score', val: '86%', color: 'text-brand' },
                    { label: 'Pathway Overlap', val: '74%', color: 'text-purple-400' },
                    { label: 'Transcriptomic Reversal', val: '81%', color: 'text-emerald-400' },
                    { label: 'Evidence Closeness', val: '88%', color: 'text-cyan-400' }
                  ].map((stat, idx) => (
                    <div key={idx} className="bg-[#0b0d10] border border-white/5 p-3 rounded-xl">
                      <span className="text-[8px] text-slate-500 font-bold uppercase tracking-wider block">{stat.label}</span>
                      <span className={`text-[18px] font-black ${stat.color} block mt-1`}>{stat.val}</span>
                    </div>
                  ))}
                </div>
                <p className="text-[10px] text-slate-400 leading-relaxed font-semibold">
                  Multi-factor scores indicate significant Jaccard path overlaps inside KEGG AMPK and MAPK signaling cascades, backed by 8 clinical trials and 14 literature examples.
                </p>
              </motion.div>
            )}

            {activeDemo === 'transcript' && (
              <motion.div
                key="transcript-demo"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
                  <span className="text-[10px] text-emerald-400 font-black uppercase tracking-widest">Workspace B: Expression Reversal Matrix</span>
                  <span className="text-[8px] bg-slate-900 border border-white/5 px-2 py-0.5 rounded text-slate-400 font-bold">LINCS L1000 DATASET</span>
                </div>
                <h4 className="text-base font-black text-white">Consensus Signature Reversal Score</h4>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[9px] text-slate-400 font-bold uppercase">
                    <span>Disease Signature Overlap (Z-Score reversal)</span>
                    <span className="text-emerald-400 font-black">-2.45 Reversal Index</span>
                  </div>
                  <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-400 rounded-full" style={{ width: '82%' }} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-[10px] pt-2">
                  <div className="bg-[#0b0d10] border border-white/5 p-3 rounded-xl">
                    <span className="text-[8px] text-emerald-400 font-bold uppercase tracking-wider block mb-1">Top Reverted Downregulated Genes</span>
                    <span className="font-mono text-slate-300">TP53, STK11, AMPK, SIRT1</span>
                  </div>
                  <div className="bg-[#0b0d10] border border-white/5 p-3 rounded-xl">
                    <span className="text-[8px] text-rose-400 font-bold uppercase tracking-wider block mb-1">Top Reverted Upregulated Genes</span>
                    <span className="font-mono text-slate-300">MTOR, AKT1, PIK3CA, VEGFA</span>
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
                className="space-y-4"
              >
                <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
                  <span className="text-[10px] text-purple-400 font-black uppercase tracking-widest">Workspace C: Force-Directed Subgraph</span>
                  <span className="text-[8px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded font-bold">D3 LAYER ACTIVE</span>
                </div>
                <h4 className="text-base font-black text-white">Visual Signaling Cascade Mappings</h4>

                <div className="flex flex-wrap gap-2 text-[8px] font-black uppercase pt-1">
                  <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded">Compound: Metformin</span>
                  <span className="bg-purple-500/10 text-purple-400 border border-purple-500/20 px-2 py-0.5 rounded">Targets: PRKAA1, SIRT1</span>
                  <span className="bg-pink-500/10 text-pink-400 border border-pink-500/20 px-2 py-0.5 rounded">Pathways: AMPK Signaling</span>
                  <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded">Indication: Colorectal Cancer</span>
                </div>
                <div className="h-20 bg-slate-900 border border-white/5 rounded-xl flex items-center justify-center text-[9px] text-slate-500 font-bold uppercase select-none animate-pulse">
                  Rendering interactive physics-driven visualization nodes...
                </div>
              </motion.div>
            )}

            {activeDemo === 'hypothesis' && (
              <motion.div
                key="hypothesis-demo"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
                  <span className="text-[10px] text-amber-400 font-black uppercase tracking-widest">Workspace D: Scientific Evidence Dossier</span>
                  <span className="text-[8px] bg-brand/10 text-brand border border-brand/20 px-2 py-0.5 rounded font-bold">READY TO EXPORT</span>
                </div>
                <h4 className="text-base font-black text-white">Mechanistic Target Hypothesis Summary</h4>
                
                <div className="bg-[#0b0d10] border border-white/5 p-3 rounded-xl border-l-2 border-brand/40 text-[10px] leading-relaxed text-slate-300">
                  &ldquo;Dual-pathway target modulation suggests Metformin overrides colorectal tissue cell cycle checkpoints. This provides a robust pathway to arrest downstream targets, bypassing standard kinase inhibition resistance.&rdquo;
                </div>
                <div className="flex gap-3 text-[8.5px] font-extrabold uppercase">
                  <button className="bg-brand text-slate-900 px-3.5 py-1.5 rounded-lg font-black cursor-pointer">Export Nature PDF</button>
                  <button className="border border-white/10 hover:bg-white/5 text-slate-400 px-3.5 py-1.5 rounded-lg cursor-pointer">BibTeX Citation</button>
                </div>
              </motion.div>
            )}

          </AnimatePresence>

          <div className="mt-8 pt-4 border-t border-white/5 flex items-center justify-between select-none">
            <span className="text-[9px] text-slate-500 font-medium">All demo dashboards reflect actual mathematical matrices built in locally.</span>
            <button 
              onClick={() => navigate('/dashboard')}
              className="text-brand text-[9.5px] font-black uppercase tracking-wider flex items-center gap-0.5 group hover:translate-x-0.5 transition-transform"
            >
              Enter Dashboard
              <ChevronRight size={11} />
            </button>
          </div>
        </div>

      </section>

      {/* ── SECTION 8: USE CASES ───────────────────────────────────────────────── */}
      <section id="usecases" className="relative z-10 w-full bg-[#0b0d10]/40 border-y border-white/5 py-24 select-none">
        <div className="max-w-7xl mx-auto px-6 text-center">
          
          <span className="bg-brand/10 text-brand px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-widest border border-brand/20">
            Translational Research Areas
          </span>
          <h2 className="text-2xl font-black text-white uppercase tracking-tight mt-3">
            Scientific Use Cases
          </h2>
          <p className="text-slate-400 text-xs mt-1.5 max-w-xl mx-auto leading-relaxed">
            Pharmix.Analyzer supports diverse discovery pathways in clinical pharmacology and oncology.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto mt-12 text-left">
            {[
              { 
                title: 'Drug Repurposing Research', 
                desc: 'Map existing licensed compounds to novel pathways and indications, bypassing early safety assays.' 
              },
              { 
                title: 'Cancer Systems Biology', 
                desc: 'Audit phosphorylation pathways and oncological signaling cascades in cell line models.' 
              },
              { 
                title: 'Translational Pharmacology', 
                desc: 'Translate basic molecular target binders into clinical hypotheses backed by trials data.' 
              },
              { 
                title: 'Molecular Mechanism Discovery', 
                desc: 'Discover complex cellular modes of action for uncharacterized lead candidates.' 
              }
            ].map((u, idx) => (
              <div 
                key={idx} 
                className="bg-slate-950/60 border border-white/5 p-5 rounded-2xl hover:border-brand/20 transition-all shadow-lg"
              >
                <div className="text-[11px] font-black text-slate-200 uppercase mb-2">{u.title}</div>
                <p className="text-[10px] text-slate-400 leading-relaxed font-semibold">{u.desc}</p>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* ── SECTION 9: TECHNICAL ARCHITECTURE ──────────────────────────────────── */}
      <section id="architecture" className="relative z-10 w-full max-w-7xl mx-auto px-6 py-24 select-none">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Architecture Details Left (6/12) */}
          <div className="lg:col-span-6 space-y-6 text-left">
            <span className="bg-brand/10 text-brand px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-widest border border-brand/20">
              Technical Architecture
            </span>
            <h2 className="text-2xl font-black text-white uppercase tracking-tight">
              Offline-First Systems Biology Engine
            </h2>
            <p className="text-slate-400 text-xs leading-relaxed font-semibold">
              Pharmix.Analyzer runs fully on localhost, providing complete hardware-aware calculations and secure dataset queries.
            </p>

            <div className="space-y-4 pt-2">
              <div className="bg-[#0b0d10]/40 border border-white/5 p-4 rounded-xl">
                <span className="text-[9.5px] text-brand font-black uppercase tracking-wider block mb-1">Adaptive NLP Pipeline</span>
                <p className="text-[10px] text-slate-400 leading-relaxed font-semibold">
                  Embeddings networks read semantic concepts across abstracts, locating latent connections without heavy GPU cloud dependency.
                </p>
              </div>

              <div className="bg-[#0b0d10]/40 border border-white/5 p-4 rounded-xl">
                <span className="text-[9.5px] text-cyan-400 font-black uppercase tracking-wider block mb-1">Offline Neo4j Graph Database</span>
                <p className="text-[10px] text-slate-400 leading-relaxed font-semibold">
                  Transactions pull directly from SQLite and local Neo4j endpoints, keeping your proprietary biomedical intellectual property safe.
                </p>
              </div>
            </div>
          </div>

          {/* Architecture Blueprint Stack Right (6/12) */}
          <div className="lg:col-span-6 bg-slate-950/70 border border-white/5 rounded-3xl p-6.5 shadow-2xl relative overflow-hidden text-left">
            <div className="absolute top-0 right-0 w-[180px] h-[180px] bg-brand/5 rounded-full blur-[100px]" />
            
            <div className="flex items-center gap-2 mb-5">
              <Cpu size={16} className="text-brand" />
              <h3 className="text-xs font-black text-slate-200 uppercase">Platform Technology Stack</h3>
            </div>

            <div className="grid grid-cols-2 gap-4 text-[10px]">
              <div className="bg-[#0b0d10] border border-white/5 p-4 rounded-xl">
                <span className="text-[8px] text-slate-500 font-bold uppercase tracking-wider block mb-2">FRONTEND LAYERS</span>
                <ul className="space-y-1 font-bold text-slate-300">
                  <li>• React v19.0</li>
                  <li>• Vite dev server</li>
                  <li>• D3 interactive canvas</li>
                  <li>• Tailwind CSS Styling</li>
                </ul>
              </div>

              <div className="bg-[#0b0d10] border border-white/5 p-4 rounded-xl">
                <span className="text-[8px] text-slate-500 font-bold uppercase tracking-wider block mb-2">BACKEND CORE</span>
                <ul className="space-y-1 font-bold text-slate-300">
                  <li>• FastAPI framework</li>
                  <li>• Uvicorn Python runtime</li>
                  <li>• Neo4j Graph Server</li>
                  <li>• SQLite persistence</li>
                </ul>
              </div>
            </div>

            <div className="bg-[#0b0d10]/40 border border-white/5 p-3 rounded-lg text-[9px] font-semibold text-slate-500 mt-5 flex items-center gap-2">
              <Shield className="text-brand shrink-0" size={12} />
              <span>Conforms to proprietary scientific research security rules. 100% Localhost Only.</span>
            </div>
          </div>

        </div>
      </section>

      {/* ── SECTION 10: FINAL CINEMATIC CTA ────────────────────────────────────── */}
      <section className="relative z-10 w-full border-t border-white/5 py-24 select-none text-center">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] h-[300px] bg-brand/5 rounded-full blur-[140px] pointer-events-none" />
        
        <div className="max-w-4xl mx-auto px-6 space-y-6 relative">
          <span className="bg-brand/10 text-brand px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-widest border border-brand/20">
            Get Started
          </span>
          
          <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-white uppercase leading-tight">
            Accelerate Biomedical Discovery.
          </h2>
          
          <p className="text-slate-400 text-xs sm:text-sm max-w-xl mx-auto leading-relaxed font-semibold">
            From pathways to publication dossiers—all in one secure, localhost scientific intelligence platform.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <button
              onClick={() => navigate('/dashboard')}
              className="group px-7.5 py-4 rounded-xl bg-brand hover:bg-brand-light text-slate-900 text-xs font-black uppercase tracking-widest transition-all cursor-pointer shadow-lg shadow-brand/25 flex items-center gap-3"
            >
              Launch Platform Dashboard
              <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform text-slate-900" />
            </button>
            
            <a
              href="#demo"
              className="px-7.5 py-4 border border-white/10 hover:border-brand/45 rounded-xl bg-white/[0.01] hover:bg-brand/5 text-slate-300 text-xs font-black uppercase tracking-widest transition-all cursor-pointer flex items-center gap-1.5"
            >
              Explore Demo Workspaces
            </a>
          </div>
        </div>
      </section>

      {/* ── FOOTER ─────────────────────────────────────────────────────────────── */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between border-t border-white/5 mt-auto text-slate-500 text-[10px] font-bold uppercase tracking-wider select-none">
        <span>© {new Date().getFullYear()} Pharmix.Analyzer. All Rights Reserved.</span>
        <span>Offline-First Research-Grade Systems Pharmacology Workbench</span>
      </footer>
    </div>
  );
}

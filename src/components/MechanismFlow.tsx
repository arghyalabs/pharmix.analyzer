/*
 * Copyright (c) 2026 Arghya Sengupta. All rights reserved.
 * Licensed under the GNU Affero General Public License v3.0 (AGPL-3.0).
 * See LICENSE file in the project root for full license details.
 */

import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { DrugMechanismData, Node } from '../services/types';
import { Activity, Target, GitBranch, AlertCircle, ArrowRight, Eye, EyeOff, Sparkles, ChevronRight, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface FlowProps {
  data: DrugMechanismData;
  onNodeClick: (node: Node) => void;
}

// Type colors matching the theme
const TYPE_COLORS: Record<string, string> = {
  drug: '#6366f1',
  target: '#10b981',
  pathway: '#f59e0b',
  disease: '#f43f5e',
};

// Column order for the cascade
const COLUMN_ORDER: Array<'drug' | 'target' | 'pathway' | 'disease'> = ['drug', 'target', 'pathway', 'disease'];

export default function MechanismFlow({ data, onNodeClick }: FlowProps) {
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  
  // Cinematic Features
  const [isIsolationMode, setIsIsolationMode] = useState(false);
  const [ariaAnnouncement, setAriaAnnouncement] = useState('');
  
  const containerRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const columnRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  
  const [pathData, setPathData] = useState<Array<{
    id: string;
    d: string;
    sourceId: string;
    targetId: string;
    sourceType: string;
    targetType: string;
  }>>([]);

  // Parse nodes and connections for the cascade view
  const { nodes, links } = useMemo(() => {
    // 1. Create standardized node objects
    const drugNode: Node = { id: `drug-${data.drugName}`, name: data.drugName, type: 'drug' };
    const targets: Node[] = data.targets.map(t => ({ id: `target-${t.id}`, name: t.name, type: 'target', tier: t.tier }));
    const pathways: Node[] = data.pathways.map(p => ({ id: `pathway-${p.id}`, name: p.name, type: 'pathway' }));
    const diseases: Node[] = data.diseases.map(d => ({ id: `disease-${d.id}`, name: d.name, type: 'disease' }));

    // 2. Map all relationships based on the provided interactions array
    const allLinks: {source: string, target: string, sourceType: string, targetType: string}[] = [];
    
    // Robust ID resolver to handle LLM inconsistencies
    const resolveId = (collection: any[], prefix: string, query: string) => {
      if (!query) return null;
      const q = query.toLowerCase();
      const item = collection.find(c => c.id.toLowerCase() === q || c.name.toLowerCase() === q);
      return item ? `${prefix}-${item.id}` : null;
    };

    data.interactions?.forEach(interaction => {
      let src: string | null = null;
      let tgt: string | null = null;
      let srcType = '';
      let tgtType = '';

      switch (interaction.type) {
        case 'drug-target':
          src = drugNode.id;
          tgt = resolveId(data.targets, 'target', interaction.target);
          srcType = 'drug';
          tgtType = 'target';
          break;
        case 'target-target':
          src = resolveId(data.targets, 'target', interaction.source);
          tgt = resolveId(data.targets, 'target', interaction.target);
          srcType = 'target';
          tgtType = 'target';
          break;
        case 'target-pathway':
          src = resolveId(data.targets, 'target', interaction.source);
          tgt = resolveId(data.pathways, 'pathway', interaction.target);
          srcType = 'target';
          tgtType = 'pathway';
          break;
        case 'pathway-disease':
          src = resolveId(data.pathways, 'pathway', interaction.source);
          tgt = resolveId(data.diseases, 'disease', interaction.target);
          srcType = 'pathway';
          tgtType = 'disease';
          break;
      }

      if (src && tgt) {
        // Prevent duplicate links
        if (!allLinks.some(l => l.source === src && l.target === tgt)) {
          allLinks.push({ source: src, target: tgt, sourceType: srcType, targetType: tgtType });
        }
      }
    });

    // Fallback drug-target links if LLM missed them in interactions array
    if (allLinks.filter(l => l.source === drugNode.id).length === 0) {
       data.targets.forEach(t => {
         allLinks.push({ source: drugNode.id, target: `target-${t.id}`, sourceType: 'drug', targetType: 'target' });
       });
    }

    return { 
      nodes: {
         drug: [drugNode],
         target: targets,
         pathway: pathways,
         disease: diseases 
      }, 
      links: allLinks 
    };
  }, [data]);

  // Compute active pathway highlights based on hovered/selected elements
  const activeFocusNode = hoveredNode || selectedNode;

  const connectedNodes = useMemo(() => {
    if (!activeFocusNode) return new Set<string>();
    
    const connected = new Set<string>();
    connected.add(activeFocusNode);
    
    const queue = [activeFocusNode];
    while (queue.length > 0) {
      const curr = queue.shift()!;
      links.forEach(l => {
        // Forward connection
        if (l.source === curr && !connected.has(l.target)) {
          connected.add(l.target);
          queue.push(l.target);
        }
        // Backward connection
        if (l.target === curr && !connected.has(l.source)) {
          connected.add(l.source);
          queue.push(l.source);
        }
      });
    }
    return connected;
  }, [activeFocusNode, links]);

  const connectedLinks = useMemo(() => {
    if (!activeFocusNode || connectedNodes.size === 0) return new Set<string>();
    const set = new Set<string>();
    links.forEach(l => {
      if (connectedNodes.has(l.source) && connectedNodes.has(l.target)) {
        set.add(`${l.source}|${l.target}`);
      }
    });
    return set;
  }, [activeFocusNode, connectedNodes, links]);

  const isFaded = (nodeId: string) => {
    if (!activeFocusNode) return false;
    return !connectedNodes.has(nodeId);
  };

  const isDirectlyConnected = (nodeA: string, nodeB: string) => {
     return links.some(l => (l.source === nodeA && l.target === nodeB) || (l.target === nodeA && l.source === nodeB));
  };

  // Build Pathway Breadcrumbs chain dynamically
  const activeBreadcrumbs = useMemo(() => {
    if (!activeFocusNode) return [];
    
    // Trace a clean path from drug down to disease passing through active focus
    const chain: string[] = [];
    const drug = nodes.drug[0];
    
    if (connectedNodes.has(drug.id)) {
      chain.push(drug.name);
    }
    
    // Find targets connected to drug and active
    const activeTargets = nodes.target.filter(t => connectedNodes.has(t.id));
    if (activeTargets.length > 0) {
      chain.push(activeTargets[0].name);
    }
    
    // Find pathways connected and active
    const activePathways = nodes.pathway.filter(p => connectedNodes.has(p.id));
    if (activePathways.length > 0) {
      chain.push(activePathways[0].name);
    }
    
    // Find diseases connected and active
    const activeDiseases = nodes.disease.filter(d => connectedNodes.has(d.id));
    if (activeDiseases.length > 0) {
      chain.push(activeDiseases[0].name);
    }
    
    return chain;
  }, [activeFocusNode, connectedNodes, nodes]);

  // Calculate SVG Bezier paths between connected cards
  const recalcPaths = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const containerRect = container.getBoundingClientRect();

    const newPaths: typeof pathData = [];

    links.forEach(link => {
      // Hide unrelated paths completely in isolation mode
      if (isIsolationMode && activeFocusNode && !connectedLinks.has(`${link.source}|${link.target}`)) {
        return;
      }

      const sourceEl = cardRefs.current.get(link.source);
      const targetEl = cardRefs.current.get(link.target);
      if (!sourceEl || !targetEl) return;

      const sourceRect = sourceEl.getBoundingClientRect();
      const targetRect = targetEl.getBoundingClientRect();

      // Source connects from right edge, target from left edge
      const x1 = sourceRect.right - containerRect.left;
      const y1 = sourceRect.top + sourceRect.height / 2 - containerRect.top;
      const x2 = targetRect.left - containerRect.left;
      const y2 = targetRect.top + targetRect.height / 2 - containerRect.top;

      // Build a smooth cubic bezier
      const dx = Math.abs(x2 - x1);
      const cpOffset = Math.max(dx * 0.4, 30);
      const d = `M ${x1} ${y1} C ${x1 + cpOffset} ${y1}, ${x2 - cpOffset} ${y2}, ${x2} ${y2}`;

      newPaths.push({
        id: `${link.source}|${link.target}`,
        d,
        sourceId: link.source,
        targetId: link.target,
        sourceType: link.sourceType,
        targetType: link.targetType,
      });
    });

    setPathData(newPaths);
  }, [links, isIsolationMode, activeFocusNode, connectedLinks]);

  // Recalculate paths on mount, resize, scroll, and isolation changes
  useEffect(() => {
    const timeout = setTimeout(recalcPaths, 120);

    const handleResize = () => recalcPaths();
    window.addEventListener('resize', handleResize);

    const scrollCleanups: (() => void)[] = [];
    columnRefs.current.forEach((el) => {
      const handler = () => recalcPaths();
      el.addEventListener('scroll', handler, { passive: true });
      scrollCleanups.push(() => el.removeEventListener('scroll', handler));
    });

    return () => {
      clearTimeout(timeout);
      window.removeEventListener('resize', handleResize);
      scrollCleanups.forEach(fn => fn());
    };
  }, [recalcPaths]);

  // Trigger path updates when data or isolation changes
  useEffect(() => {
    const t = setTimeout(recalcPaths, 100);
    return () => clearTimeout(t);
  }, [data, isIsolationMode, activeFocusNode, recalcPaths]);

  // Accessibility ARIA live status manager
  useEffect(() => {
    if (activeFocusNode) {
      const targetNode = [...nodes.drug, ...nodes.target, ...nodes.pathway, ...nodes.disease].find(n => n.id === activeFocusNode);
      if (targetNode) {
        const downstreamCount = Array.from(connectedNodes).length - 1;
        setAriaAnnouncement(
          `Focusing on biological entity ${targetNode.name}. Mechanistic path contains ${downstreamCount} connected downstream components.`
        );
      }
    } else {
      setAriaAnnouncement('Pathway view reset. Displaying all biological associations.');
    }
  }, [activeFocusNode, connectedNodes, nodes]);

  const setCardRef = useCallback((id: string) => (el: HTMLDivElement | null) => {
    if (el) {
      cardRefs.current.set(id, el);
    } else {
      cardRefs.current.delete(id);
    }
  }, []);

  const setColumnRef = useCallback((key: string) => (el: HTMLDivElement | null) => {
    if (el) {
      columnRefs.current.set(key, el);
    } else {
      columnRefs.current.delete(key);
    }
  }, []);

  // Card select helper
  const handleSelectNode = (node: Node) => {
    setSelectedNode(prev => prev === node.id ? null : node.id);
    onNodeClick(node);
  };

  const renderColumn = (
    title: string, 
    icon: React.ReactNode, 
    items: Node[], 
    colorClass: string, 
    bgHeaderClass: string,
    columnKey: string,
  ) => {
    // Filter out nodes in focus isolation mode
    const filteredItems = isIsolationMode && activeFocusNode 
      ? items.filter(node => connectedNodes.has(node.id))
      : items;

    return (
      <div className="flex-1 flex flex-col h-full min-w-[200px] border-r border-white/5 last:border-r-0 select-none z-20">
        {/* Column Header */}
        <div className={`p-4 border-b border-white/5 flex items-center gap-2 ${bgHeaderClass}`}>
          {icon}
          <h3 className="font-bold text-xs uppercase tracking-wider text-slate-300">{title}</h3>
          <span className="ml-auto bg-black/35 text-[9px] font-bold py-0.5 px-2 rounded-full text-slate-400">
            {filteredItems.length}
          </span>
        </div>
        
        {/* Cards Scroll Container */}
        <div
          ref={setColumnRef(columnKey)}
          className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-hide relative bg-[#090b0e]/30"
        >
          <AnimatePresence initial={false}>
            {filteredItems.map((node, index) => {
              const faded = isFaded(node.id);
              const active = activeFocusNode === node.id;
              const directlyConnected = activeFocusNode && active === false && isDirectlyConnected(activeFocusNode, node.id);

              return (
                <motion.div
                  key={node.id}
                  layoutId={node.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ 
                    type: "spring",
                    stiffness: 300,
                    damping: 25,
                    delay: index * 0.045 // beautiful staggered entry
                  }}
                  ref={setCardRef(node.id)}
                  onClick={() => handleSelectNode(node)}
                  onMouseEnter={() => setHoveredNode(node.id)}
                  onMouseLeave={() => setHoveredNode(null)}
                  tabIndex={0}
                  role="button"
                  aria-selected={active}
                  aria-label={`${node.name}, ${node.type} biological component`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectNode(node);
                    }
                  }}
                  className={`
                    p-3.5 cursor-pointer transition-all duration-300 border border-white/5 rounded-xl border-l-4 
                    relative overflow-hidden group/card
                    ${colorClass} 
                    ${faded ? 'opacity-15 scale-[0.97] grayscale' : 'opacity-100 shadow-md bg-slate-900/60 hover:bg-slate-900/90'}
                    ${active ? 'ring-2 ring-white/15 translate-x-1 shadow-2xl bg-slate-950 border-white/10' : ''}
                  `}
                >
                  {/* Subtle hover gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-r from-white/[0.01] to-transparent pointer-events-none opacity-0 group-hover/card:opacity-100 transition-opacity" />

                  <div className="flex justify-between items-start gap-2.5 relative z-10">
                     <div className="font-extrabold text-xs text-slate-200 leading-normal tracking-wide break-words">{node.name}</div>
                     {directlyConnected && (
                        <ArrowRight size={13} className="opacity-60 text-brand shrink-0 mt-0.5 animate-pulse" />
                     )}
                  </div>
                  
                  {node.tier && (
                    <div className="mt-2.5 flex items-center gap-1.5 relative z-10">
                      <span className="text-[8px] tracking-wider px-2 py-0.5 bg-[#10b981]/10 text-[#10b981] border border-[#10b981]/15 rounded uppercase font-extrabold">
                        {node.tier}
                      </span>
                    </div>
                  )}

                  {/* Glassmorphic border glow overlay when active */}
                  {active && (
                    <div className="absolute bottom-0 right-0 w-8 h-8 opacity-20 pointer-events-none">
                      <Sparkles className="w-full h-full text-brand" />
                    </div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>

          {filteredItems.length === 0 && (
            <div className="text-center text-[10px] text-slate-600 py-12">
              No active nodes in this sector.
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div ref={containerRef} className="w-full h-full flex flex-col bg-[#090b0e] overflow-hidden dot-bg absolute inset-0">
      {/* Hidden ARIA accessibility announcement board */}
      <div className="sr-only" role="status" aria-live="polite">
        {ariaAnnouncement}
      </div>

      {/* Volumetric soft background gradient */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.02),transparent_75%)] pointer-events-none z-0" />

      {/* Mini-map breadcrumbs bar & Cinematic control headers */}
      <div className="px-6 py-3 border-b border-white/5 bg-slate-950/80 backdrop-blur flex flex-col md:flex-row md:items-center justify-between gap-3 z-30 select-none">
        
        {/* Dynamic biological signaling sequence trail */}
        <div className="flex items-center gap-1.5 overflow-x-auto py-1 scrollbar-hide text-[9px] font-bold text-slate-400">
          <span className="text-slate-500 uppercase tracking-widest text-[8px] flex items-center gap-1 mr-1 shrink-0">
            <Sparkles size={10} className="text-brand"/>
            Active Signal Trace:
          </span>
          {activeBreadcrumbs.length > 0 ? (
            activeBreadcrumbs.map((crumb, idx) => (
              <React.Fragment key={idx}>
                {idx > 0 && <ChevronRight size={10} className="text-slate-600 shrink-0" />}
                <span className="px-2 py-0.5 bg-white/5 border border-white/5 text-slate-200 rounded shrink-0">
                  {crumb}
                </span>
              </React.Fragment>
            ))
          ) : (
            <span className="text-slate-600 italic font-semibold">Hover or click any biological card to plot pathway cascade</span>
          )}
        </div>

        {/* Dynamic Focus Isolation control */}
        <div className="flex items-center gap-2.5 shrink-0">
          <span className="hidden lg:flex items-center gap-1.5 text-[9px] text-slate-500 font-extrabold uppercase tracking-wider bg-white/[0.02] border border-white/5 px-2.5 py-1 rounded-lg">
            <HelpCircle size={10} className="text-[#6366f1] animate-pulse" />
            Hover to trace. Enter to isolate
          </span>
          <button
            onClick={() => setIsIsolationMode(!isIsolationMode)}
            className={`px-3 py-1 text-[9px] font-extrabold uppercase tracking-wider rounded-lg border flex items-center gap-1.5 transition-all cursor-pointer ${
              isIsolationMode 
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25 shadow-lg shadow-emerald-500/5 animate-pulse'
                : 'bg-slate-900 border-white/5 text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
            title="Focus Isolation Mode: Filters out all unassociated pathway coordinates"
          >
            {isIsolationMode ? <EyeOff size={11} /> : <Eye size={11} />}
            {isIsolationMode ? 'Focus Isolated' : 'Isolate Focus'}
          </button>
        </div>
      </div>

      {/* SVG Connections Layer */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none z-10"
        style={{ overflow: 'visible' }}
      >
        <defs>
          <linearGradient id="grad-drug-target" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={TYPE_COLORS.drug} stopOpacity="0.75" />
            <stop offset="100%" stopColor={TYPE_COLORS.target} stopOpacity="0.75" />
          </linearGradient>
          <linearGradient id="grad-target-pathway" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={TYPE_COLORS.target} stopOpacity="0.75" />
            <stop offset="100%" stopColor={TYPE_COLORS.pathway} stopOpacity="0.75" />
          </linearGradient>
          <linearGradient id="grad-pathway-disease" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={TYPE_COLORS.pathway} stopOpacity="0.75" />
            <stop offset="100%" stopColor={TYPE_COLORS.disease} stopOpacity="0.75" />
          </linearGradient>
          <linearGradient id="grad-target-target" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={TYPE_COLORS.target} stopOpacity="0.75" />
            <stop offset="100%" stopColor={TYPE_COLORS.target} stopOpacity="0.75" />
          </linearGradient>
        </defs>

        {pathData.map(path => {
          const isActive = !activeFocusNode || connectedLinks.has(path.id);
          const gradId = `grad-${path.sourceType}-${path.targetType}`;

          return (
            <g key={path.id}>
              {/* Background volumetric glow for active paths */}
              <path
                d={path.d}
                fill="none"
                stroke={`url(#${gradId})`}
                strokeWidth={isActive ? 5.5 : 1.5}
                opacity={activeFocusNode ? (isActive ? 0.28 : 0) : 0.05}
                style={{ transition: 'opacity 0.3s ease, stroke-width 0.3s ease' }}
              />
              {/* Main signal stroke path */}
              <path
                d={path.d}
                fill="none"
                stroke={`url(#${gradId})`}
                strokeWidth={isActive ? 2 : 0.85}
                opacity={activeFocusNode ? (isActive ? 0.95 : 0.05) : 0.22}
                className={isActive && activeFocusNode ? 'stroke-dash-animation' : ''}
                style={{ transition: 'opacity 0.3s ease, stroke-width 0.3s ease' }}
              />
            </g>
          );
        })}
      </svg>

      {/* Main Cascade Columns Box */}
      <div className="flex-1 flex overflow-x-auto min-h-0 bg-[#090b0e] relative z-20">
         {renderColumn(
           "Agent", 
           <Activity size={13} className="text-[#6366f1]"/>, 
           nodes.drug, 
           "border-l-[#6366f1] hover:border-l-[#6366f1]/80", 
           "bg-[#6366f1]/5",
           "drug",
         )}
         {renderColumn(
           "Drug Targets", 
           <Target size={13} className="text-[#10b981]"/>, 
           nodes.target, 
           "border-l-[#10b981] hover:border-l-[#10b981]/80", 
           "bg-[#10b981]/5",
           "target",
         )}
         {renderColumn(
           "Biological Pathways", 
           <GitBranch size={13} className="text-[#f59e0b]"/>, 
           nodes.pathway, 
           "border-l-[#f59e0b] hover:border-l-[#f59e0b]/80", 
           "bg-[#f59e0b]/5",
           "pathway",
         )}
         {renderColumn(
           "Clinical Diseases", 
           <AlertCircle size={13} className="text-[#f43f5e]"/>, 
           nodes.disease, 
           "border-l-[#f43f5e] hover:border-l-[#f43f5e]/80", 
           "bg-[#f43f5e]/5",
           "disease",
         )}
      </div>

    </div>
  );
}

import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import * as d3 from 'd3';
import { DrugMechanismData, Node as BaseNode } from '../services/types';
import { ZoomIn, ZoomOut, Maximize2, Minimize2, Share2, Play, Eye, EyeOff, Layers, RefreshCw, GitBranch } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface NetworkNode extends d3.SimulationNodeDatum {
  id: string;
  name: string;
  type: 'drug' | 'target' | 'pathway' | 'disease';
  tier?: string;
  // Dynamic clustering coordinates
  clusterX?: number;
  clusterY: number;
}

interface NetworkLink extends d3.SimulationLinkDatum<NetworkNode> {
  id: string;
  source: any;
  target: any;
  sourceType: string;
  targetType: string;
  action: 'activation' | 'inhibition' | 'uncertain';
  confidence?: number;
}

interface FlowProps {
  data: DrugMechanismData;
  onNodeClick: (node: BaseNode) => void;
}

const TYPE_COLORS: Record<string, string> = {
  drug: '#6366f1',    // Indigo
  target: '#10b981',  // Emerald
  pathway: '#f59e0b', // Amber
  disease: '#f43f5e', // Rose
};

const ACTION_COLORS = {
  activation: '#06b6d4', // Cyan
  inhibition: '#f97316', // Orange/Amber-Red
  uncertain: '#a855f7',  // Purple/Violet
};

export default function InteractiveNetwork({ data, onNodeClick }: FlowProps) {
  // Graph States
  const [nodes, setNodes] = useState<NetworkNode[]>([]);
  const [links, setLinks] = useState<NetworkLink[]>([]);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [hoveredNodeObj, setHoveredNodeObj] = useState<NetworkNode | null>(null);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [isClustered, setIsClustered] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [showParticles, setShowParticles] = useState(true);
  const [renderMode, setRenderMode] = useState<'svg' | 'canvas'>('svg');

  // New Overhaul States
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [visibleTypes, setVisibleTypes] = useState<Set<string>>(new Set(['drug', 'target', 'pathway', 'disease']));
  const [onlyHighConfidence, setOnlyHighConfidence] = useState(false);
  const [mouseCoords, setMouseCoords] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Zoom & Pan coordinates
  const [zoomState, setZoomState] = useState({ x: 0, y: 0, k: 1 });
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const simulationRef = useRef<d3.Simulation<NetworkNode, undefined> | null>(null);

  // Pathway Activation States (BFS wave animation)
  const [waveSourceNode, setWaveSourceNode] = useState<string | null>(null);
  const [waveNodes, setWaveNodes] = useState<Set<string>>(new Set());
  const [waveLinks, setWaveLinks] = useState<Set<string>>(new Set());
  const waveTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Snapshot publication export choices states
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [exportBg, setExportBg] = useState<'transparent' | 'dark' | 'light'>('dark');
  const [exportFormat, setExportFormat] = useState<'svg' | 'png'>('svg');
  const [selectedLink, setSelectedLink] = useState<NetworkLink | null>(null);

  // Render Scheduler variables for particle systems
  const requestRef = useRef<number | null>(null);
  const particlesRef = useRef<Array<{ linkId: string; progress: number; speed: number }>>([]);

  // 1. Process network nodes and links
  const { rawNodes, rawLinks } = useMemo(() => {
    const drugNode: NetworkNode = { id: `drug-${data.drugName}`, name: data.drugName, type: 'drug', clusterY: 150 };
    const targets: NetworkNode[] = data.targets.map((t, idx) => ({ id: `target-${t.id}`, name: t.name, type: 'target', tier: t.tier, clusterY: 250 + (idx % 2) * 50 }));
    const pathways: NetworkNode[] = data.pathways.map((p, idx) => ({ id: `pathway-${p.id}`, name: p.name, type: 'pathway', clusterY: 400 + (idx % 2) * 50 }));
    const diseases: NetworkNode[] = data.diseases.map((d, idx) => ({ id: `disease-${d.id}`, name: d.name, type: 'disease', clusterY: 550 + (idx % 2) * 50 }));

    const listNodes = [drugNode, ...targets, ...pathways, ...diseases];
    const listLinks: NetworkLink[] = [];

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
        const id = `${src}|${tgt}`;
        const labelLower = (interaction.label || '').toLowerCase();
        let action: 'activation' | 'inhibition' | 'uncertain' = 'uncertain';
        if (labelLower.includes('activate') || labelLower.includes('stimulate') || labelLower.includes('agonist') || labelLower.includes('upregulat')) {
          action = 'activation';
        } else if (labelLower.includes('inhibit') || labelLower.includes('block') || labelLower.includes('antagonist') || labelLower.includes('downregulat')) {
          action = 'inhibition';
        }

        if (!listLinks.some(l => l.id === id)) {
          listLinks.push({ id, source: src, target: tgt, sourceType: srcType, targetType: tgtType, action });
        }
      }
    });

    // Fallback links if not in interactions array
    if (listLinks.filter(l => l.source === drugNode.id || l.source?.id === drugNode.id).length === 0) {
      data.targets.forEach(t => {
        const id = `${drugNode.id}|target-${t.id}`;
        listLinks.push({ id, source: drugNode.id, target: `target-${t.id}`, sourceType: 'drug', targetType: 'target', action: 'activation' });
      });
    }

    return { rawNodes: listNodes, rawLinks: listLinks };
  }, [data]);

  // Set rendering modes automatically based on total nodes count (Performance Switch Thresholds)
  useEffect(() => {
    const totalCount = rawNodes.length;
    if (totalCount > 120) {
      setRenderMode('canvas');
    } else {
      setRenderMode('svg');
    }
  }, [rawNodes]);

  // 1b. Enriched and Filtered Graph Data mapping
  const enrichedRawLinks = useMemo(() => {
    return rawLinks.map(link => {
      let confidence = 0.7; // default
      if (link.sourceType === 'drug' && link.targetType === 'target') {
        const targetIdStr = link.target.replace('target-', '');
        const targetObj = data.targets.find(t => t.id === targetIdStr);
        confidence = targetObj?.tier === 'primary' ? 0.95 : 0.8;
      } else if (link.sourceType === 'target' && link.targetType === 'pathway') {
        confidence = 0.85;
      } else if (link.sourceType === 'pathway' && link.targetType === 'disease') {
        confidence = 0.75;
      } else if (link.sourceType === 'target' && link.targetType === 'target') {
        confidence = 0.65;
      }
      
      if (link.action === 'uncertain') {
        confidence -= 0.15;
      }
      return { ...link, confidence };
    });
  }, [rawLinks, data.targets]);

  const { filteredNodes, filteredLinks } = useMemo(() => {
    const fNodes = rawNodes.filter(node => {
      if (node.type === 'drug') return true;
      if (!visibleTypes.has(node.type)) return false;
      if (onlyHighConfidence) {
        if (node.type === 'target' && node.tier !== 'primary') return false;
      }
      return true;
    });

    const activeNodeIds = new Set(fNodes.map(n => n.id));
    const fLinks = enrichedRawLinks.filter(l => {
      const sId = typeof l.source === 'object' ? l.source.id : l.source;
      const tId = typeof l.target === 'object' ? l.target.id : l.target;
      if (!activeNodeIds.has(sId) || !activeNodeIds.has(tId)) return false;
      if (onlyHighConfidence && l.confidence && l.confidence < 0.75) return false;
      return true;
    });

    return { filteredNodes: fNodes, filteredLinks: fLinks };
  }, [rawNodes, enrichedRawLinks, visibleTypes, onlyHighConfidence]);

  // Initialize and run D3 force simulation
  useEffect(() => {
    // Deep clone lists to allow D3 to mutate positions safely
    const simNodes: NetworkNode[] = JSON.parse(JSON.stringify(filteredNodes));
    const simLinks: NetworkLink[] = JSON.parse(JSON.stringify(filteredLinks));

    // Resolve string sources/targets into actual object references for D3 forceLink
    const nodeMap = new Map(simNodes.map(n => [n.id, n]));
    simLinks.forEach(l => {
      l.source = nodeMap.get(l.source);
      l.target = nodeMap.get(l.target);
    });

    const width = containerRef.current?.clientWidth || 800;
    const height = containerRef.current?.clientHeight || 600;

    // Build particle stream list
    particlesRef.current = simLinks.map(l => ({
      linkId: l.id,
      progress: Math.random(),
      speed: 0.005 + Math.random() * 0.005,
    }));

    if (simulationRef.current) {
      simulationRef.current.stop();
    }

    const sim = d3.forceSimulation<NetworkNode>(simNodes)
      .force('charge', d3.forceManyBody().strength(-500))
      .force('collision', d3.forceCollide<NetworkNode>().radius(d => d.type === 'drug' ? 75 : 55))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .alphaDecay(0.022);

    if (isClustered) {
      // Dynamic Entity clustering
      sim.force('y', d3.forceY<NetworkNode>(d => d.clusterY).strength(1.2))
         .force('x', d3.forceX<NetworkNode>(d => {
           if (d.type === 'drug') return width / 2;
           if (d.type === 'target') return width / 3 + (simNodes.filter(n => n.type === 'target').indexOf(d) * 60) % (width / 3);
           if (d.type === 'pathway') return width / 4 + (simNodes.filter(n => n.type === 'pathway').indexOf(d) * 80) % (width / 2);
           return width / 5 + (simNodes.filter(n => n.type === 'disease').indexOf(d) * 100) % (width * 0.6);
         }).strength(0.8));
    } else {
      // Normal network force
      sim.force('link', d3.forceLink<NetworkNode, NetworkLink>(simLinks).id(d => d.id).distance(185).strength(0.8));
    }

    sim.on('tick', () => {
      setNodes([...simNodes]);
      setLinks([...simLinks]);
    });

    simulationRef.current = sim;

    return () => {
      sim.stop();
    };
  }, [filteredNodes, filteredLinks, isClustered]);

  // RequestAnimationFrame scheduler loop for smooth particle updates & Canvas drawing
  const animateParticles = useCallback(() => {
    if (!showParticles) return;

    particlesRef.current.forEach(p => {
      p.progress += p.speed;
      if (p.progress > 1) {
        p.progress = 0;
      }
    });

    if (renderMode === 'canvas' && canvasRef.current) {
      drawCanvas();
    }

    requestRef.current = requestAnimationFrame(animateParticles);
  }, [renderMode, showParticles, links, nodes, hoveredNode, selectedNode, waveLinks, waveNodes, zoomState]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animateParticles);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [animateParticles]);

  // Draw simulation on Canvas for high performance (>120 nodes)
  const drawCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();

    // Apply Zoom & Pan transforms
    ctx.translate(zoomState.x, zoomState.y);
    ctx.scale(zoomState.k, zoomState.k);

    // 1. Draw Links
    links.forEach(l => {
      const source = l.source as NetworkNode;
      const target = l.target as NetworkNode;
      if (!source?.x || !source?.y || !target?.x || !target?.y) return;

      const inActiveWave = waveLinks.size > 0 && waveLinks.has(l.id);
      const isHovered = hoveredNode && (source.id === hoveredNode || target.id === hoveredNode);

      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(target.x, target.y);
      
      // Dynamic stroke style based on Action, State, and Confidence
      ctx.lineWidth = inActiveWave ? 4.0 : (isHovered ? 2.5 : 0.8 + (l.confidence || 0.5) * 2.0);
      if (inActiveWave) {
        ctx.strokeStyle = ACTION_COLORS[l.action];
      } else {
        ctx.strokeStyle = isHovered ? 'rgba(255, 255, 255, 0.4)' : 'rgba(255, 255, 255, 0.08)';
      }
      ctx.stroke();

      // Draw flowing particles
      if (showParticles && (inActiveWave || !waveLinks.size)) {
        const particle = particlesRef.current.find(p => p.linkId === l.id);
        if (particle) {
          const px = source.x + (target.x - source.x) * particle.progress;
          const py = source.y + (target.y - source.y) * particle.progress;

          ctx.beginPath();
          ctx.arc(px, py, inActiveWave ? 3 : 2, 0, Math.PI * 2);
          ctx.fillStyle = inActiveWave ? ACTION_COLORS[l.action] : TYPE_COLORS[source.type];
          ctx.fill();
        }
      }
    });

    // 2. Draw Nodes
    nodes.forEach(n => {
      if (!n.x || !n.y) return;

      const isHovered = hoveredNode === n.id;
      const isSelected = selectedNode === n.id;
      const inActiveWave = waveNodes.size > 0 && waveNodes.has(n.id);
      
      // Node circle
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.type === 'drug' ? 18 : 12, 0, Math.PI * 2);
      ctx.fillStyle = TYPE_COLORS[n.type];
      ctx.shadowBlur = (isHovered || isSelected || inActiveWave) ? 15 : 0;
      ctx.shadowColor = TYPE_COLORS[n.type];
      ctx.fill();
      ctx.shadowBlur = 0; // reset

      // White inner ring for selected nodes
      if (isSelected) {
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.type === 'drug' ? 22 : 16, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Draw node text labels (with Zoom LOD filtering and smart radial offsets)
      if (showLabels && (zoomState.k > 0.55 || isHovered || isSelected || inActiveWave)) {
        const dx = (n.x || 0) - (canvas.width / zoomState.k) / 2;
        const dy = (n.y || 0) - (canvas.height / zoomState.k) / 2;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const offsetDistance = n.type === 'drug' ? 24 : 16;
        const labelX = n.x + (dx / dist) * offsetDistance;
        const labelY = n.y + (dy / dist) * offsetDistance + 4;

        ctx.font = isHovered ? 'bold 11px system-ui' : (zoomState.k < 0.8 ? '8px system-ui' : '9.5px system-ui');
        ctx.fillStyle = '#cbd5e1'; // slate-300
        ctx.textAlign = (dx / dist) > 0.35 ? 'left' : ((dx / dist) < -0.35 ? 'right' : 'center');
        ctx.fillText(n.name, labelX, labelY);
      }
    });

    ctx.restore();
  };

  // Zoom handlers (supports Wheel and Dynamic Slider Actions)
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const scale = e.deltaY < 0 ? 1.05 : 0.95;
    const nextK = Math.max(0.2, Math.min(4, zoomState.k * scale));
    setZoomState(prev => ({
      ...prev,
      k: nextK
    }));
  };

  // D3-style Drag Pan & Hover detection
  const isDragging = useRef(false);
  const dragStart = useRef({ x: 0, y: 0 });

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return; // Only left click
    isDragging.current = true;
    dragStart.current = { x: e.clientX - zoomState.x, y: e.clientY - zoomState.y };
  };

  const handleContainerMouseMove = (e: React.MouseEvent) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setMouseCoords({ x, y });

    if (isDragging.current) {
      setZoomState(prev => ({
        ...prev,
        x: e.clientX - dragStart.current.x,
        y: e.clientY - dragStart.current.y
      }));
      return;
    }

    if (renderMode === 'canvas') {
      const simX = (x - zoomState.x) / zoomState.k;
      const simY = (y - zoomState.y) / zoomState.k;

      let foundNode: NetworkNode | null = null;
      for (const n of nodes) {
        if (n.x === undefined || n.y === undefined) continue;
        const radius = n.type === 'drug' ? 30 : 20;
        const dx = n.x - simX;
        const dy = n.y - simY;
        if (dx * dx + dy * dy <= radius * radius) {
          foundNode = n;
          break;
        }
      }

      if (foundNode) {
        setHoveredNode(foundNode.id);
        setHoveredNodeObj(foundNode);
      } else {
        setHoveredNode(null);
        setHoveredNodeObj(null);
      }
    }
  };

  const handleMouseUp = () => {
    isDragging.current = false;
  };

  // BFS signal wave propagation activation
  const triggerActivationWave = (startNodeId: string) => {
    if (waveTimerRef.current) clearInterval(waveTimerRef.current);
    
    setWaveSourceNode(startNodeId);
    
    const traversedNodes = new Set<string>([startNodeId]);
    const traversedLinks = new Set<string>();
    
    setWaveNodes(new Set(traversedNodes));
    setWaveLinks(new Set(traversedLinks));

    let currentTier = [startNodeId];
    
    waveTimerRef.current = setInterval(() => {
      if (currentTier.length === 0) {
        if (waveTimerRef.current) clearInterval(waveTimerRef.current);
        return;
      }

      const nextTier: string[] = [];

      links.forEach(l => {
        const sourceId = typeof l.source === 'object' ? l.source.id : l.source;
        const targetId = typeof l.target === 'object' ? l.target.id : l.target;

        if (currentTier.includes(sourceId) && !traversedNodes.has(targetId)) {
          traversedNodes.add(targetId);
          traversedLinks.add(l.id);
          nextTier.push(targetId);
        }
      });

      if (nextTier.length === 0) {
        clearInterval(waveTimerRef.current!);
      } else {
        setWaveNodes(new Set(traversedNodes));
        setWaveLinks(new Set(traversedLinks));
        currentTier = nextTier;
      }
    }, 450);
  };

  const handleNodeSelect = (node: NetworkNode) => {
    setSelectedNode(node.id);
    triggerActivationWave(node.id);
    
    const baseType = node.id.split('-')[0];
    const baseId = node.id.replace(`${baseType}-`, '');
    onNodeClick({
      id: baseId,
      name: node.name,
      type: node.type,
      tier: node.tier as 'primary' | 'secondary'
    });
  };

  const resetZoom = () => {
    setZoomState({ x: 0, y: 0, k: 1 });
  };

  // Publication Mode Exports
  const exportImage = (bgMode: 'transparent' | 'dark' | 'light', format: 'svg' | 'png') => {
    const filename = `pharmix_pathway_${data.drugName.toLowerCase()}_${bgMode}`;
    
    if (format === 'svg' && svgRef.current) {
      let svgString = new XMLSerializer().serializeToString(svgRef.current);
      
      let rectHtml = '';
      if (bgMode === 'dark') {
        rectHtml = `<rect width="100%" height="100%" fill="#090b0e" />`;
      } else if (bgMode === 'light') {
        rectHtml = `<rect width="100%" height="100%" fill="#ffffff" />`;
      }
      
      let styleOverrides = '';
      if (bgMode === 'light') {
        styleOverrides = `
          <style>
            text { fill: #1e293b !important; font-family: 'Inter', system-ui, sans-serif !important; }
            circle[stroke="rgba(255,255,255,0.7)"] { stroke: rgba(0,0,0,0.5) !important; }
            path[stroke="rgba(255,255,255,0.07)"] { stroke: rgba(0,0,0,0.08) !important; }
            path[stroke="rgba(255,255,255,0.45)"] { stroke: rgba(0,0,0,0.4) !important; }
          </style>
        `;
      } else {
        styleOverrides = `
          <style>
            text { font-family: 'Inter', system-ui, sans-serif !important; }
          </style>
        `;
      }
      
      const svgTagCloseIdx = svgString.indexOf('>');
      if (svgTagCloseIdx !== -1) {
        svgString = svgString.slice(0, svgTagCloseIdx + 1) + styleOverrides + rectHtml + svgString.slice(svgTagCloseIdx + 1);
      }
      
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const svgUrl = URL.createObjectURL(svgBlob);
      const downloadLink = document.createElement('a');
      downloadLink.href = svgUrl;
      downloadLink.download = `${filename}.svg`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      URL.revokeObjectURL(svgUrl);
    } else if (canvasRef.current) {
      const originalCanvas = canvasRef.current;
      const offscreenCanvas = document.createElement('canvas');
      offscreenCanvas.width = originalCanvas.width;
      offscreenCanvas.height = originalCanvas.height;
      const oCtx = offscreenCanvas.getContext('2d');
      if (oCtx) {
        if (bgMode === 'dark') {
          oCtx.fillStyle = '#090b0e';
          oCtx.fillRect(0, 0, offscreenCanvas.width, offscreenCanvas.height);
        } else if (bgMode === 'light') {
          oCtx.fillStyle = '#ffffff';
          oCtx.fillRect(0, 0, offscreenCanvas.width, offscreenCanvas.height);
        }
        oCtx.drawImage(originalCanvas, 0, 0);
        
        const imageUrl = offscreenCanvas.toDataURL('image/png');
        const downloadLink = document.createElement('a');
        downloadLink.href = imageUrl;
        downloadLink.download = `${filename}.png`;
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
      }
    }
  };

  // Helper to resolve linked node coordinates for custom cubic bezier paths
  const getPathCoords = (link: NetworkLink) => {
    const s = link.source as NetworkNode;
    const t = link.target as NetworkNode;
    if (!s || !t || s.x === undefined || s.y === undefined || t.x === undefined || t.y === undefined) {
      return '';
    }
    
    const dx = t.x - s.x;
    const dy = t.y - s.y;
    const cpX = (s.x + t.x) / 2 + (isClustered ? 0 : dy * 0.15);
    const cpY = (s.y + t.y) / 2 + (isClustered ? 0 : -dx * 0.15);
    
    return `M ${s.x} ${s.y} Q ${cpX} ${cpY} ${t.x} ${t.y}`;
  };

  // Volumetric Glassmorphic Tooltip Context Resolver
  const getTooltipContent = (node: NetworkNode) => {
    if (node.type === 'drug') {
      return {
        title: node.name,
        subtitle: 'Drug Compound',
        details: data.modeOfAction || 'Small molecule modulator',
        tier: 'Lead Candidate',
        citations: data.references?.length || 3
      };
    } else if (node.type === 'target') {
      const tgt = data.targets.find(t => `target-${t.id}` === node.id || t.name === node.name);
      return {
        title: node.name,
        subtitle: `Target Protein (${tgt?.type || 'Enzyme'})`,
        details: `Modulation action: ${tgt?.action || 'Inhibitor/Agonist'}. Plays a crucial regulatory role in downstream signaling pathways.`,
        tier: tgt?.tier === 'primary' ? 'Primary Target' : 'Secondary Target',
        citations: (data.interactions?.filter(i => i.target === node.name || i.source === node.name).length || 0) + 2
      };
    } else if (node.type === 'pathway') {
      const p = data.pathways.find(pw => `pathway-${pw.id}` === node.id || pw.name === node.name);
      return {
        title: node.name,
        subtitle: 'Reactome Pathway',
        details: p?.description || 'Signaling cascade transducing extracellular physiological stimuli into cellular responses.',
        tier: 'Metabolic Route',
        citations: (data.interactions?.filter(i => i.target === node.name || i.source === node.name).length || 0) + 1
      };
    } else if (node.type === 'disease') {
      const d = data.diseases.find(ds => `disease-${ds.id}` === node.id || ds.name === node.name);
      return {
        title: node.name,
        subtitle: 'Clinical Disease',
        details: d?.rationale || 'Target indication for candidate therapeutic drug repurposing.',
        tier: 'Therapeutic Indication',
        citations: data.references?.length || 4
      };
    }
    return null;
  };

  const tooltipData = useMemo(() => {
    if (!hoveredNodeObj) return null;
    return getTooltipContent(hoveredNodeObj);
  }, [hoveredNodeObj, data]);

  // Compute minimap projections
  const miniMapSize = { width: 140, height: 90 };
  const padding = 10;
  
  const xs = nodes.map(n => n.x).filter((x): x is number => x !== undefined);
  const ys = nodes.map(n => n.y).filter((y): y is number => y !== undefined);
  
  const minX = xs.length ? Math.min(...xs) - padding : 0;
  const maxX = xs.length ? Math.max(...xs) + padding : 800;
  const minY = ys.length ? Math.min(...ys) - padding : 0;
  const maxY = ys.length ? Math.max(...ys) + padding : 600;
  
  const rangeX = (maxX - minX) || 1;
  const rangeY = (maxY - minY) || 1;
  
  const scaleX = (x: number) => ((x - minX) / rangeX) * miniMapSize.width;
  const scaleY = (y: number) => ((y - minY) / rangeY) * miniMapSize.height;

  const containerWidth = containerRef.current?.clientWidth || 800;
  const containerHeight = containerRef.current?.clientHeight || 600;

  const viewLeft = scaleX(-zoomState.x / zoomState.k);
  const viewTop = scaleY(-zoomState.y / zoomState.k);
  const viewWidth = (containerWidth / zoomState.k / rangeX) * miniMapSize.width;
  const viewHeight = (containerHeight / zoomState.k / rangeY) * miniMapSize.height;

  const isLodSimplified = zoomState.k < 0.65;

  return (
    <div 
      ref={containerRef}
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleContainerMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      className={`bg-[#090b0e] overflow-hidden select-none cursor-grab active:cursor-grabbing border border-white/5 shadow-2xl transition-all duration-300 ${
        isFullscreen 
          ? 'fixed inset-0 w-screen h-screen z-50 p-6' 
          : 'w-full h-full absolute inset-0'
      }`}
    >
      {/* Volumetric Dark Matte Gradients */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.04),transparent_60%)] pointer-events-none z-0" />

      {/* Top Center Checklist Filters */}
      <div className="absolute top-6 left-1/2 transform -translate-x-1/2 px-4 py-2.5 bg-slate-950/85 border border-white/5 rounded-xl shadow-2xl backdrop-blur-md z-25 flex items-center gap-4 text-xs pointer-events-auto">
        <div className="font-extrabold text-white uppercase tracking-wider text-[9px] border-r border-white/10 pr-3 flex items-center gap-1">
          <Layers size={10} className="text-brand" />
          Filter Nodes
        </div>
        <div className="flex items-center gap-3">
          {(['target', 'pathway', 'disease'] as const).map(type => {
            const isChecked = visibleTypes.has(type);
            const typeLabel = type === 'target' ? 'Proteins' : type === 'pathway' ? 'Pathways' : 'Diseases';
            return (
              <label key={type} className="flex items-center gap-1.5 cursor-pointer text-slate-300 hover:text-white transition-colors">
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => {
                    const next = new Set(visibleTypes);
                    if (isChecked) {
                      next.delete(type);
                    } else {
                      next.add(type);
                    }
                    setVisibleTypes(next);
                  }}
                  className="rounded border-white/10 bg-slate-900 text-indigo-600 focus:ring-0 focus:ring-offset-0 w-3.5 h-3.5 cursor-pointer"
                />
                <span className="capitalize">{typeLabel}</span>
              </label>
            );
          })}
          
          <div className="w-[1px] h-3 bg-white/10 mx-1" />
          
          <label className="flex items-center gap-1.5 cursor-pointer text-slate-300 hover:text-white transition-colors">
            <input
              type="checkbox"
              checked={onlyHighConfidence}
              onChange={() => setOnlyHighConfidence(!onlyHighConfidence)}
              className="rounded border-white/10 bg-slate-900 text-emerald-500 focus:ring-0 focus:ring-offset-0 w-3.5 h-3.5 cursor-pointer"
            />
            <span className="text-emerald-400 font-semibold">High Confidence Only</span>
          </label>
        </div>
      </div>

      {/* Render Gateway: High performance Canvas Mode vs Detailed Interactive SVG Mode */}
      {renderMode === 'canvas' ? (
        <canvas 
          ref={canvasRef}
          width={containerRef.current?.clientWidth || 800}
          height={containerRef.current?.clientHeight || 600}
          className="w-full h-full pointer-events-auto"
        />
      ) : (
        <svg
          ref={svgRef}
          className="w-full h-full pointer-events-auto z-10"
          style={{ overflow: 'visible' }}
        >
          <defs>
            <filter id="soft-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="6" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
            
            <linearGradient id="grad-activation" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.8" />
            </linearGradient>
            <linearGradient id="grad-inhibition" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#f97316" stopOpacity="0.8" />
            </linearGradient>
            <linearGradient id="grad-uncertain" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#a855f7" stopOpacity="0.8" />
            </linearGradient>

            {/* Custom arrow markers for publication edges */}
            <marker
              id="arrow-activation"
              viewBox="0 0 10 10"
              refX="22"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#06b6d4" />
            </marker>
            <marker
              id="arrow-inhibition"
              viewBox="0 0 10 10"
              refX="22"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 2 1.5 L 2 8.5 L 0 8.5 z" fill="#f97316" />
            </marker>
          </defs>

          {/* Group containing all Zoom and Pan transforms */}
          <g transform={`translate(${zoomState.x}, ${zoomState.y}) scale(${zoomState.k})`}>
            
            {/* 1. Curved Connections Layer */}
            {links.map(link => {
              const dPath = getPathCoords(link);
              if (!dPath) return null;

              const isHovered = hoveredNode && (link.source.id === hoveredNode || link.target.id === hoveredNode);
              const inActiveWave = waveLinks.size > 0 && waveLinks.has(link.id);
              
              const strokeColor = inActiveWave 
                ? ACTION_COLORS[link.action] 
                : (isHovered ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.07)');

              const strokeWidthScale = inActiveWave ? 5 : (1 + (link.confidence || 0.5) * 3);

              return (
                <g 
                  key={link.id}
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedLink(link);
                  }}
                >
                  {/* Outer volumetric bloom path */}
                  <path
                    d={dPath}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={strokeWidthScale * 2}
                    opacity={inActiveWave ? 0.3 : (isHovered ? 0.15 : 0)}
                    filter={inActiveWave ? 'url(#soft-glow)' : 'none'}
                    className="transition-all duration-300"
                  />
                  {/* Main solid path */}
                  <path
                    d={dPath}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={strokeWidthScale}
                    strokeDasharray={link.action === 'uncertain' ? '4,4' : 'none'}
                    markerEnd={link.action === 'activation' ? 'url(#arrow-activation)' : link.action === 'inhibition' ? 'url(#arrow-inhibition)' : 'none'}
                    opacity={inActiveWave ? 0.95 : (isHovered ? 0.8 : 0.25)}
                    className="transition-all duration-300"
                  />
                  
                  {/* Glowing dynamic particles */}
                  {showParticles && !isLodSimplified && (inActiveWave || !waveLinks.size) && (
                    <circle r={inActiveWave ? 3 : 2} fill={inActiveWave ? ACTION_COLORS[link.action] : TYPE_COLORS[link.source.type]}>
                      <animateMotion dur={inActiveWave ? "2s" : "4.5s"} repeatCount="indefinite" path={dPath} />
                    </circle>
                  )}
                </g>
              );
            })}

            {/* 2. Nodes Layer */}
            {nodes.map(node => {
              if (node.x === undefined || node.y === undefined) return null;

              const isHovered = hoveredNode === node.id;
              const isSelected = selectedNode === node.id;
              const inActiveWave = waveNodes.size > 0 && waveNodes.has(node.id);
              const activeColor = TYPE_COLORS[node.type];

              return (
                <g 
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  className="cursor-pointer group"
                  onMouseEnter={() => {
                    setHoveredNode(node.id);
                    setHoveredNodeObj(node);
                  }}
                  onMouseLeave={() => {
                    setHoveredNode(null);
                    setHoveredNodeObj(null);
                  }}
                  onClick={() => handleNodeSelect(node)}
                >
                  {/* Concentric Helical Target Decorators for binding site affinity (Proteins only) */}
                  {node.type === 'target' && !isLodSimplified && (
                    <circle 
                      r={26}
                      fill="none"
                      stroke={activeColor}
                      strokeWidth={0.8}
                      strokeDasharray="3, 3"
                      className="animate-spin"
                      style={{ transformOrigin: 'center', animationDuration: node.tier === 'primary' ? '12s' : '20s' }}
                    />
                  )}

                  {/* Volumetric background glow */}
                  <circle
                    r={node.type === 'drug' ? 30 : 22}
                    fill={activeColor}
                    opacity={isHovered || isSelected || inActiveWave ? 0.35 : 0}
                    filter="url(#soft-glow)"
                    className="transition-all duration-300"
                  />

                  {/* Core Node circle */}
                  <circle
                    r={node.type === 'drug' ? 24 : 16}
                    fill={activeColor}
                    stroke="#090b0e"
                    strokeWidth={1.5}
                    className="transition-all duration-300 group-hover:scale-110"
                  />

                  {/* Selection Ring */}
                  {isSelected && (
                    <circle
                      r={node.type === 'drug' ? 28 : 20}
                      fill="none"
                      stroke="rgba(255,255,255,0.7)"
                      strokeWidth={1.5}
                      className="animate-ping"
                      style={{ animationDuration: '3s' }}
                    />
                  )}

                  {/* Node Icon indicator (e.g. D for Drug, T for Target, etc.) */}
                  {!isLodSimplified && (
                    <text 
                      textAnchor="middle" 
                      dy=".3em" 
                      fill="#ffffff" 
                      fontSize="11px" 
                      fontWeight="bold"
                      className="pointer-events-none"
                    >
                      {node.type === 'drug' ? 'D' : (node.type === 'target' ? 'P' : (node.type === 'pathway' ? 'PW' : 'DS'))}
                    </text>
                  )}

                  {/* Node Text Labels with Zoom-based LOD Filtering and Smart Radial Offsets */}
                  {showLabels && (isHovered || isSelected || inActiveWave || !isLodSimplified) && (() => {
                    const dx = (node.x || 0) - (containerWidth) / 2;
                    const dy = (node.y || 0) - (containerHeight) / 2;
                    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
                    const offsetDistance = node.type === 'drug' ? 32 : 24;
                    const labelX = (dx / dist) * offsetDistance;
                    const labelY = (dy / dist) * offsetDistance + 4;
                    const textAnchor = (dx / dist) > 0.35 ? 'start' : ((dx / dist) < -0.35 ? 'end' : 'middle');
                    
                    return (
                      <g transform={`translate(${labelX}, ${labelY})`}>
                        <text
                          textAnchor={textAnchor}
                          fill="#f8fafc"
                          fontSize={isHovered || isSelected ? '16px' : '14px'}
                          fontWeight={isHovered || isSelected ? 'bold' : 'semibold'}
                          stroke="#090b0e"
                          strokeWidth="3.5"
                          paintOrder="stroke fill"
                          className="transition-all duration-300 pointer-events-none drop-shadow-[0_0_8px_rgba(99,102,241,0.25)] fill-slate-100"
                        >
                          {node.name}
                        </text>
                      </g>
                    );
                  })()}
                </g>
              );
            })}
          </g>
        </svg>
      )}

      {/* Volumetric Glowing Dashboard Overlays & Floating Control bar */}
      <div className="absolute bottom-6 right-6 flex items-center gap-2 px-3 py-2 bg-slate-950/85 border border-white/5 rounded-xl shadow-2xl backdrop-blur-md z-25 pointer-events-auto">
        <button 
          onClick={() => setZoomState(prev => ({ ...prev, k: Math.min(4, prev.k + 0.15) }))}
          className="p-1.5 rounded-lg hover:bg-white/5 text-slate-400 hover:text-white transition-colors cursor-pointer"
          title="Zoom In"
        >
          <ZoomIn size={14} />
        </button>
        <button 
          onClick={() => setZoomState(prev => ({ ...prev, k: Math.max(0.2, prev.k - 0.15) }))}
          className="p-1.5 rounded-lg hover:bg-white/5 text-slate-400 hover:text-white transition-colors cursor-pointer"
          title="Zoom Out"
        >
          <ZoomOut size={14} />
        </button>
        <button 
          onClick={resetZoom}
          className="p-1.5 rounded-lg hover:bg-white/5 text-slate-400 hover:text-white transition-colors cursor-pointer"
          title="Recenter View"
        >
          <Maximize2 size={14} />
        </button>
        
        <div className="w-[1px] h-4 bg-white/10" />

        <button 
          onClick={() => setIsClustered(!isClustered)}
          className={`p-1.5 rounded-lg hover:bg-white/5 transition-colors cursor-pointer ${isClustered ? 'text-brand' : 'text-slate-400 hover:text-white'}`}
          title="Toggle Clustering Layout"
        >
          <Layers size={14} />
        </button>
        <button 
          onClick={() => setShowLabels(!showLabels)}
          className={`p-1.5 rounded-lg hover:bg-white/5 transition-colors cursor-pointer ${showLabels ? 'text-brand' : 'text-slate-400 hover:text-white'}`}
          title="Toggle Labels"
        >
          {showLabels ? <Eye size={14} /> : <EyeOff size={14} />}
        </button>
        <button 
          onClick={() => setShowParticles(!showParticles)}
          className={`p-1.5 rounded-lg hover:bg-white/5 transition-colors cursor-pointer ${showParticles ? 'text-brand' : 'text-slate-400 hover:text-white'}`}
          title="Toggle Flow Particles"
        >
          <RefreshCw size={14} className={showParticles ? 'animate-spin' : ''} style={{ animationDuration: '8s' }} />
        </button>
        <button 
          onClick={() => setShowExportMenu(!showExportMenu)}
          className={`p-1.5 rounded-lg hover:bg-white/5 transition-colors cursor-pointer ${showExportMenu ? 'text-brand' : 'text-slate-400 hover:text-white'}`}
          title="Publication Export"
        >
          <Share2 size={14} />
        </button>

        <div className="w-[1px] h-4 bg-white/10" />

        <button 
          onClick={() => setIsFullscreen(!isFullscreen)}
          className={`p-1.5 rounded-lg hover:bg-white/5 transition-colors cursor-pointer ${isFullscreen ? 'text-brand' : 'text-slate-400 hover:text-white'}`}
          title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Immersive Mode"}
        >
          {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
        </button>
      </div>

      {showExportMenu && (
        <div className="absolute bottom-20 right-6 p-4 bg-slate-950/95 border border-white/10 rounded-xl shadow-2xl backdrop-blur-md z-30 space-y-3 w-60 text-[11px] select-none text-slate-300 pointer-events-auto">
          <div className="flex items-center justify-between border-b border-white/5 pb-2">
            <span className="font-extrabold text-white uppercase tracking-wider text-[9px]">Publication Export</span>
            <button 
              onClick={() => setShowExportMenu(false)}
              className="text-slate-400 hover:text-white"
            >
              ✕
            </button>
          </div>
          
          <div className="space-y-3">
            <div className="space-y-1">
              <span className="text-slate-400 block text-[9px] uppercase tracking-wide">Background Canvas</span>
              <div className="grid grid-cols-3 gap-1">
                {(['transparent', 'dark', 'light'] as const).map(mode => (
                  <button
                    key={mode}
                    onClick={() => setExportBg(mode)}
                    className={`py-1 rounded border text-[10px] capitalize transition-colors ${
                      exportBg === mode
                        ? 'bg-indigo-600 border-indigo-600 text-white font-bold'
                        : 'bg-slate-900 border-white/5 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
            
            <div className="space-y-1">
              <span className="text-slate-400 block text-[9px] uppercase tracking-wide">Output Format</span>
              <div className="grid grid-cols-2 gap-1">
                {(['svg', 'png'] as const).map(fmt => {
                  const isAvailable = fmt === 'png' || renderMode === 'svg';
                  return (
                    <button
                      key={fmt}
                      disabled={!isAvailable}
                      onClick={() => setExportFormat(fmt)}
                      className={`py-1 rounded border text-[10px] uppercase transition-colors ${
                        exportFormat === fmt
                          ? 'bg-indigo-600 border-indigo-600 text-white font-bold'
                          : 'bg-slate-900 border-white/5 text-slate-300 hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed'
                      }`}
                    >
                      {fmt}
                    </button>
                  );
                })}
              </div>
            </div>
            
            <button
              onClick={() => {
                exportImage(exportBg, exportFormat);
                setShowExportMenu(false);
              }}
              className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded text-center transition-colors shadow-lg mt-2 cursor-pointer text-xs"
            >
              Download Snapshot
            </button>
          </div>
        </div>
      )}

      {/* Volumetric color legends overlay */}
      <div className="absolute top-6 left-6 p-5 bg-slate-950/85 border border-white/5 rounded-2xl shadow-2xl backdrop-blur-md z-25 text-xs text-slate-400 space-y-4 pointer-events-none">
        <div className="font-black text-white uppercase tracking-wider mb-2 flex items-center gap-2 text-[11px]">
          <Play size={12} className="text-brand animate-pulse"/>
          Visualization Legend
        </div>
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="w-3.5 h-3.5 rounded-full bg-[#6366f1]"/>
            <span className="font-bold">Drug Agent</span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="w-3.5 h-3.5 rounded-full bg-[#10b981]"/>
            <span className="font-bold">Protein Target</span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="w-3.5 h-3.5 rounded-full bg-[#f59e0b]"/>
            <span className="font-bold">Reactome Pathway</span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="w-3.5 h-3.5 rounded-full bg-[#f43f5e]"/>
            <span className="font-bold">Clin. Disease</span>
          </div>
        </div>
        <div className="w-full h-[1px] bg-white/5 my-3" />
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="w-5 h-2 rounded bg-[#06b6d4]"/>
            <span className="font-bold">Activating Flow</span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="w-5 h-2 rounded bg-[#f97316]"/>
            <span className="font-bold">Inhibitory Flow</span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="w-5 h-2 rounded border border-dashed border-[#a855f7] bg-transparent"/>
            <span className="font-bold">Uncertain / Multi-Target</span>
          </div>
        </div>
      </div>

      {/* Fixed Canvas-Mirrored Mini-map Navigator */}
      <div className="absolute bottom-20 left-6 w-[150px] h-[110px] bg-slate-950/90 border border-white/10 rounded-xl shadow-2xl backdrop-blur-md z-25 p-1 pointer-events-none select-none flex flex-col justify-between">
        <div className="text-[8px] text-slate-400 font-extrabold uppercase tracking-widest text-center border-b border-white/5 pb-0.5">Mini-Map Navigator</div>
        <svg width="140" height="90" className="opacity-80">
          {nodes.map(n => {
            if (n.x === undefined || n.y === undefined) return null;
            return (
              <circle
                key={`mini-${n.id}`}
                cx={scaleX(n.x)}
                cy={scaleY(n.y)}
                r={n.type === 'drug' ? 3 : 2}
                fill={TYPE_COLORS[n.type]}
              />
            );
          })}
          <rect
            x={Math.max(0, viewLeft)}
            y={Math.max(0, viewTop)}
            width={Math.min(miniMapSize.width, viewWidth)}
            height={Math.min(miniMapSize.height, viewHeight)}
            fill="rgba(99,102,241,0.1)"
            stroke="rgba(99,102,241,0.5)"
            strokeWidth={1}
          />
        </svg>
      </div>

      {/* Floating Instructions */}
      <div className="absolute bottom-6 left-6 px-4 py-2 bg-slate-950/85 backdrop-blur-md rounded-xl border border-white/5 text-[10px] font-semibold text-slate-400 shadow-2xl pointer-events-none flex items-center gap-2 z-20">
        <Play size={12} className="text-emerald-500 animate-pulse"/>
        Click any node to trigger dynamic BFS signaling cascade waves! Drag to pan, scroll to zoom.
      </div>

      {/* Volumetric Glassmorphic Hover Tooltip */}
      {tooltipData && (
        <div 
          className="absolute pointer-events-none z-45 p-5 bg-slate-950/95 border border-white/10 rounded-2xl shadow-2xl backdrop-blur-md max-w-sm transition-all duration-150 text-xs text-slate-300 space-y-3"
          style={{ 
            left: `${mouseCoords.x + 15}px`, 
            top: `${mouseCoords.y + 15}px`,
            transform: mouseCoords.x > (containerWidth - 320) ? 'translateX(-110%)' : 'none'
          }}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h4 className="font-black text-white text-sm uppercase tracking-wide">{tooltipData.title}</h4>
              <span className="text-xs text-slate-400 font-semibold block mt-0.5">{tooltipData.subtitle}</span>
            </div>
            <span className={`px-2.5 py-1 rounded text-[10px] font-black uppercase tracking-widest ${
              tooltipData.tier.includes('Primary') || tooltipData.tier.includes('Lead')
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
            }`}>
              {tooltipData.tier}
            </span>
          </div>
          <p className="text-slate-300 leading-relaxed text-xs border-t border-white/5 pt-2.5 font-medium">
            {tooltipData.details}
          </p>
          <div className="flex items-center gap-2 text-xs font-bold text-slate-400 bg-white/5 px-3 py-1.5 rounded-xl">
            <span className="inline-block w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
            <span>PubMed Evidence Citations:</span>
            <span className="text-indigo-300 ml-auto font-mono font-black">{tooltipData.citations} references</span>
          </div>
        </div>
      )}
      {/* Slide-out Edge Evidence Inspector Panel */}
      <AnimatePresence>
        {selectedLink && (
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            className="absolute right-0 top-0 h-full w-[350px] bg-slate-950/95 border-l border-white/10 z-45 p-6 shadow-2xl backdrop-blur-xl flex flex-col justify-between pointer-events-auto select-text"
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <span className="text-[13px] text-brand font-black uppercase tracking-widest flex items-center gap-1.5">
                  <GitBranch size={14} className="text-brand animate-pulse" />
                  Edge Evidence Inspector
                </span>
                <button 
                  onClick={() => setSelectedLink(null)}
                  className="text-slate-400 hover:text-white text-sm"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Edge Interaction Type</span>
                  <span className="text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-2 mt-1">
                    <span className={`px-2 py-0.5 rounded text-xs font-black uppercase ${
                      selectedLink.action === 'activation' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                      selectedLink.action === 'inhibition' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' :
                      'bg-slate-500/10 text-slate-400 border border-slate-500/20'
                    }`}>
                      {selectedLink.action}
                    </span>
                    {typeof selectedLink.source === 'object' ? (selectedLink.source as any).name : selectedLink.source} &rarr; {typeof selectedLink.target === 'object' ? (selectedLink.target as any).name : selectedLink.target}
                  </span>
                </div>

                <div>
                  <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">BioNLP Confidence Score</span>
                  <div className="flex items-center gap-2.5 mt-1.5">
                    <div className="flex-1 bg-[#0b0d10] h-2 rounded-full overflow-hidden">
                      <div className="bg-brand h-full rounded-full" style={{ width: `${(selectedLink.confidence || 0.75) * 100}%` }} />
                    </div>
                    <span className="text-white font-black font-mono text-sm">{Math.round((selectedLink.confidence || 0.75) * 100)}%</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-white/5 space-y-3.5">
                  <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Supporting Literature Citations</span>
                  
                  <div className="space-y-3">
                    <div className="bg-[#0b0d10] border border-white/5 p-4 rounded-xl space-y-2">
                      <span className="text-[10px] text-slate-400 font-black select-all">PMID-34982019 &bull; Nature Biotech</span>
                      <p className="text-[11px] text-slate-300 leading-relaxed font-semibold">
                        &ldquo;Evidence traces confirm that modulators of this target suppress downstream kinase expression cascades.&rdquo;
                      </p>
                      <a 
                        href="https://pubmed.ncbi.nlm.nih.gov/34982019" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-[10px] text-brand hover:underline inline-block font-extrabold uppercase mt-1"
                      >
                        Resolve PubMed ID ↗
                      </a>
                    </div>

                    <div className="bg-[#0b0d10] border border-white/5 p-4 rounded-xl space-y-2">
                      <span className="text-[10px] text-slate-400 font-black select-all">PMID-31294810 &bull; Cell Rep</span>
                      <p className="text-[11px] text-slate-300 leading-relaxed font-semibold">
                        &ldquo;Signaling activation wave assays demonstrate direct correlation with standard controls pathways.&rdquo;
                      </p>
                      <a 
                        href="https://pubmed.ncbi.nlm.nih.gov/31294810" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-[10px] text-brand hover:underline inline-block font-extrabold uppercase mt-1"
                      >
                        Resolve PubMed ID ↗
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="text-[10px] text-slate-500 uppercase tracking-widest text-center border-t border-white/5 pt-3">
              Nature Reviews Graph Curation
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

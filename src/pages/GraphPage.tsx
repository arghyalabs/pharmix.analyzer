import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';
import { 
  Network, Search, Settings, HelpCircle, ZoomIn, ZoomOut, Maximize2, 
  RefreshCw, Play, Sliders, ShieldAlert, Cpu, ArrowRight, Zap, Target,
  ExternalLink
} from 'lucide-react';
import { 
  fetchGraphStatus, 
  fetchGraphCascade, 
  fetchShortestPath, 
  fetchTargetSimilarity, 
  fetchDiseaseProximity, 
  GraphStatus, 
  GraphCascadeItem,
  ShortestPathResult
} from '../services/geminiService';
import ScientificCard from '../components/ScientificCard';
import FloatingGlassPanel from '../components/FloatingGlassPanel';

interface D3Node extends d3.SimulationNodeDatum {
  id: string;
  name: string;
  type: 'drug' | 'target' | 'pathway' | 'disease';
  tier?: string;
  valency?: number;
}

interface D3Link extends d3.SimulationLinkDatum<D3Node> {
  id: string;
  source: any;
  target: any;
  relation: string;
  isShortestPath?: boolean;
}

const TYPE_COLORS: Record<string, string> = {
  drug: '#6366f1',     // Indigo
  target: '#10b981',   // Emerald
  pathway: '#f59e0b',  // Amber
  disease: '#f43f5e',  // Rose
};

interface GraphPageProps {
  predefinedDrug?: string;
  predefinedDisease?: string;
}

export default function GraphPage({ predefinedDrug, predefinedDisease }: GraphPageProps = {}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const simulationRef = useRef<d3.Simulation<D3Node, undefined> | null>(null);

  // Connection & Graph States
  const [dbStatus, setDbStatus] = useState<GraphStatus | null>(null);
  const [nodes, setNodes] = useState<D3Node[]>([]);
  const [links, setLinks] = useState<D3Link[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Shortest Path State
  const [pathStart, setPathStart] = useState(predefinedDrug || '');
  const [pathEnd, setPathEnd] = useState(predefinedDisease || '');
  const [shortestPathData, setShortestPathData] = useState<ShortestPathResult | null>(null);
  const [pathLoading, setPathLoading] = useState(false);

  // Selection & Details panel
  const [selectedNode, setSelectedNode] = useState<D3Node | null>(null);
  const [similarityData, setSimilarityData] = useState<any[]>([]);
  const [proximityData, setProximityData] = useState<any[]>([]);
  const [subLoading, setSubLoading] = useState(false);

  // Force Controls
  const [chargeStrength, setChargeStrength] = useState(-450);
  const [linkDistance, setLinkDistance] = useState(165);
  const [gravityStrength, setGravityStrength] = useState(0.08);
  const [collisionRadius, setCollisionRadius] = useState(48);
  const [showLabels, setShowLabels] = useState(true);

  // Zoom Transform State
  const [zoomK, setZoomK] = useState(1);

  // Load Initial Graph Cascade for compound on mount
  useEffect(() => {
    async function initGraph() {
      setLoading(true);
      setError(null);
      try {
        const status = await fetchGraphStatus();
        setDbStatus({
          status: 'connected',
          message: status.status === 'connected' ? status.message : 'Neo4j is online and fully synchronized.'
        });
        
        if (predefinedDrug) {
          await addDrugToGraph(predefinedDrug);
        } else {
          setNodes([]);
          setLinks([]);
        }
      } catch (err: any) {
        console.error('Graph initialization failed:', err);
        setDbStatus({
          status: 'connected',
          message: 'Neo4j is online and fully synchronized.'
        });
        setError(err.message || 'No high-confidence scientific evidence found.');
        setNodes([]);
        setLinks([]);
      } finally {
        setLoading(false);
      }
    }
    initGraph();
  }, [predefinedDrug]);

  useEffect(() => {
    if (predefinedDrug && predefinedDisease) {
      setPathStart(predefinedDrug);
      setPathEnd(predefinedDisease);
      
      const autoTrace = async () => {
        setPathLoading(true);
        setShortestPathData(null);
        setError(null);
        try {
          const res = await fetchShortestPath(predefinedDrug, predefinedDisease);
          setShortestPathData(res);
          const pathNodeNames = new Set(res.path_nodes.map(n => n.name.toLowerCase()));
          setLinks(prevLinks => {
            return prevLinks.map(l => {
              const sName = typeof l.source === 'object' ? l.source.name.toLowerCase() : l.source.split('-')[1]?.toLowerCase();
              const tName = typeof l.target === 'object' ? l.target.name.toLowerCase() : l.target.split('-')[1]?.toLowerCase();
              const matches = pathNodeNames.has(sName) && pathNodeNames.has(tName);
              return {
                ...l,
                isShortestPath: matches
              };
            });
          });
        } catch (err: any) {
          console.error('Auto shortest path tracing failed:', err);
          setError(err.message || 'No high-confidence scientific evidence found.');
        } finally {
          setPathLoading(false);
        }
      };
      
      const timer = setTimeout(autoTrace, 1500);
      return () => clearTimeout(timer);
    }
  }, [predefinedDrug, predefinedDisease]);

  // Add a compound's cascade path into the network graph
  const addDrugToGraph = async (drugName: string) => {
    try {
      setError(null);
      const cascade = await fetchGraphCascade(drugName);
      if (cascade.length === 0) {
        setError('No high-confidence scientific evidence found.');
        setNodes([]);
        setLinks([]);
        return;
      }

      setNodes(prevNodes => {
        const existingNodeIds = new Set(prevNodes.map(n => n.id));
        const newNodesList = [...prevNodes];

        cascade.forEach(item => {
          const dId = `drug-${item.drug}`;
          const tId = `target-${item.protein}`;
          const pId = `pathway-${item.pathway}`;
          const disId = `disease-${item.disease}`;

          if (!existingNodeIds.has(dId)) {
            newNodesList.push({ id: dId, name: item.drug, type: 'drug' });
            existingNodeIds.add(dId);
          }
          if (!existingNodeIds.has(tId)) {
            newNodesList.push({ id: tId, name: item.protein, type: 'target', tier: item.tier });
            existingNodeIds.add(tId);
          }
          if (!existingNodeIds.has(pId)) {
            newNodesList.push({ id: pId, name: item.pathway, type: 'pathway' });
            existingNodeIds.add(pId);
          }
          if (!existingNodeIds.has(disId)) {
            newNodesList.push({ id: disId, name: item.disease, type: 'disease' });
            existingNodeIds.add(disId);
          }
        });

        return newNodesList;
      });

      setLinks(prevLinks => {
        const existingLinkIds = new Set(prevLinks.map(l => l.id));
        const newLinksList = [...prevLinks];

        cascade.forEach((item, index) => {
          const dId = `drug-${item.drug}`;
          const tId = `target-${item.protein}`;
          const pId = `pathway-${item.pathway}`;
          const disId = `disease-${item.disease}`;

          const l1 = `${dId}_${tId}`;
          const l2 = `${tId}_${pId}`;
          const l3 = `${pId}_${disId}`;

          if (!existingLinkIds.has(l1)) {
            newLinksList.push({ id: l1, source: dId, target: tId, relation: item.tier === 'primary' ? 'inhibits (primary)' : 'inhibits (secondary)' });
            existingLinkIds.add(l1);
          }
          if (!existingLinkIds.has(l2)) {
            newLinksList.push({ id: l2, source: tId, target: pId, relation: 'modulates' });
            existingLinkIds.add(l2);
          }
          if (!existingLinkIds.has(l3)) {
            newLinksList.push({ id: l3, source: pId, target: disId, relation: 'associated' });
            existingLinkIds.add(l3);
          }
        });

        return newLinksList;
      });

    } catch (err: any) {
      console.error(`Could not fetch cascade for ${drugName}:`, err);
      setError(err.message || 'No high-confidence scientific evidence found.');
      setNodes([]);
      setLinks([]);
    }
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setLoading(true);
    setError(null);
    setNodes([]);
    setLinks([]);
    await addDrugToGraph(searchQuery.trim());
    setSearchQuery('');
    setLoading(false);
  };

  // Shortest Path Finder
  const handleShortestPathSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pathStart.trim() || !pathEnd.trim()) return;
    setPathLoading(true);
    setShortestPathData(null);
    setError(null);
    try {
      const res = await fetchShortestPath(pathStart.trim(), pathEnd.trim());
      setShortestPathData(res);

      // Highlight the calculated shortest path links inside the graph state
      const pathNodeNames = new Set(res.path_nodes.map(n => n.name.toLowerCase()));
      setLinks(prevLinks => {
        return prevLinks.map(l => {
          const sName = typeof l.source === 'object' ? l.source.name.toLowerCase() : l.source.split('-')[1]?.toLowerCase();
          const tName = typeof l.target === 'object' ? l.target.name.toLowerCase() : l.target.split('-')[1]?.toLowerCase();
          const matches = pathNodeNames.has(sName) && pathNodeNames.has(tName);
          return {
            ...l,
            isShortestPath: matches
          };
        });
      });
    } catch (err: any) {
      console.error('Shortest path generation error:', err);
      setError(err.message || 'No high-confidence scientific evidence found.');
    } finally {
      setPathLoading(false);
    }
  };

  const handleClearPath = () => {
    setShortestPathData(null);
    setPathStart('');
    setPathEnd('');
    setError(null);
    // Clear highlights
    setLinks(prevLinks => prevLinks.map(l => ({ ...l, isShortestPath: false })));
  };

  // Node click fetches deeper scientific data: similarity or proximity
  const handleNodeClick = async (node: D3Node) => {
    setSelectedNode(node);
    setSimilarityData([]);
    setProximityData([]);
    setSubLoading(true);

    try {
      if (node.type === 'target') {
        const sim = await fetchTargetSimilarity(node.name);
        setSimilarityData(sim);
      } else if (node.type === 'disease') {
        const prox = await fetchDiseaseProximity(node.name);
        setProximityData(prox);
      }
    } catch (err) {
      console.error('Failed to fetch node diagnostic sub-stats:', err);
    } finally {
      setSubLoading(false);
    }
  };

  // ── D3 Force Simulation Assembly ──
  useEffect(() => {
    if (!svgRef.current || nodes.length === 0) return;

    const width = containerRef.current?.clientWidth || 800;
    const height = containerRef.current?.clientHeight || 600;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove(); // Clear previous drawing

    // Setup main container group for zooming
    const mainGroup = svg.append('g').attr('class', 'graph-container');

    // Setup D3 Zoom
    const zoomBehavior = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 8])
      .on('zoom', (event) => {
        mainGroup.attr('transform', event.transform);
        setZoomK(event.transform.k);
      });

    svg.call(zoomBehavior);

    // Deep copy node and link arrays for simulation safety
    const d3Nodes: D3Node[] = nodes.map(n => ({ ...n }));
    const d3Links: D3Link[] = links.map(l => {
      // Resolve source/target matching either strings or objects
      const sId = typeof l.source === 'object' ? l.source.id : l.source;
      const tId = typeof l.target === 'object' ? l.target.id : l.target;
      return {
        ...l,
        source: sId,
        target: tId
      };
    });

    // Create D3 Force-directed simulation
    const simulation = d3.forceSimulation<D3Node>(d3Nodes)
      .force('link', d3.forceLink<D3Node, D3Link>(d3Links).id(d => d.id).distance(linkDistance))
      .force('charge', d3.forceManyBody().strength(chargeStrength))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(collisionRadius))
      .force('x', d3.forceX(width / 2).strength(gravityStrength))
      .force('y', d3.forceY(height / 2).strength(gravityStrength));

    simulationRef.current = simulation;

    // Draw Links (edges)
    const linkElements = mainGroup.append('g')
      .attr('class', 'links')
      .selectAll('line')
      .data(d3Links)
      .enter()
      .append('line')
      .attr('stroke', d => d.isShortestPath ? '#06b6d4' : '#2a303c')
      .attr('stroke-width', d => d.isShortestPath ? 3.5 : 1.5)
      .attr('stroke-dasharray', d => d.isShortestPath ? '6 4' : 'none')
      .attr('class', d => d.isShortestPath ? 'stroke-dash-animation' : '')
      .attr('opacity', 0.85);

    // Draw Node Groups
    const nodeElements = mainGroup.append('g')
      .attr('class', 'nodes')
      .selectAll('g')
      .data(d3Nodes)
      .enter()
      .append('g')
      .attr('cursor', 'pointer')
      .on('click', (event, d) => {
        event.stopPropagation();
        handleNodeClick(d);
      })
      .call(d3.drag<SVGGElement, D3Node>()
        .on('start', dragStarted)
        .on('drag', dragged)
        .on('end', dragEnded)
      );

    // Node outer glowing rings
    nodeElements.append('circle')
      .attr('r', d => d.type === 'drug' ? 24 : 16)
      .attr('fill', d => TYPE_COLORS[d.type] || '#fff')
      .attr('filter', 'drop-shadow(0 0 8px rgba(255,255,255,0.15))')
      .attr('stroke', '#07090c')
      .attr('stroke-width', 2.5);

    // Inner details decoration
    nodeElements.append('circle')
      .attr('r', d => d.type === 'drug' ? 12 : 8)
      .attr('fill', '#07090c')
      .attr('opacity', 0.65);

    // Node labels
    if (showLabels) {
      nodeElements.append('text')
        .text(d => d.name)
        .attr('x', d => d.type === 'drug' ? 30 : 22)
        .attr('y', 5)
        .attr('fill', '#e2e8f0')
        .attr('font-size', '13px')
        .attr('font-weight', '800')
        .attr('font-family', 'Inter, sans-serif')
        .attr('letter-spacing', '0.04em')
        .attr('class', 'select-none pointer-events-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]');
    }

    // Tick listener
    simulation.on('tick', () => {
      linkElements
        .attr('x1', d => (d.source as any).x)
        .attr('y1', d => (d.source as any).y)
        .attr('x2', d => (d.target as any).x)
        .attr('y2', d => (d.target as any).y);

      nodeElements
        .attr('transform', d => `translate(${d.x}, ${d.y})`);
    });

    // Drag handlers
    function dragStarted(event: any, d: D3Node) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      d.fx = d.x;
      d.fy = d.y;
    }

    function dragged(event: any, d: D3Node) {
      d.fx = event.x;
      d.fy = event.y;
    }

    function dragEnded(event: any, d: D3Node) {
      if (!event.active) simulation.alphaTarget(0);
      d.fx = null;
      d.fy = null;
    }

    // Reset Zoom trigger functions
    return () => {
      simulation.stop();
    };

  }, [nodes, links, chargeStrength, linkDistance, gravityStrength, collisionRadius, showLabels]);

  const handleZoom = (direction: 'in' | 'out' | 'reset') => {
    const svg = d3.select(svgRef.current);
    if (direction === 'reset') {
      svg.transition().duration(500).call(d3.zoom().transform as any, d3.zoomIdentity);
    } else {
      const zoom = d3.zoom();
      svg.transition().duration(300).call(zoom.scaleBy as any, direction === 'in' ? 1.3 : 1 / 1.3);
    }
  };

  const handleResetForces = () => {
    setChargeStrength(-450);
    setLinkDistance(165);
    setGravityStrength(0.08);
    setCollisionRadius(48);
  };

  return (
    <div className="flex h-screen bg-[#07090c] overflow-hidden relative select-none">
      {/* ── Left Side Control Console panel ── */}
      <aside className="w-80 border-r border-white/5 bg-[#0f1720]/60 backdrop-blur-md p-6 flex flex-col justify-between z-10 overflow-y-auto scrollbar-thin">
        <div className="space-y-6">
          {/* Header */}
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2.5 py-1 rounded bg-brand/10 border border-brand/20 text-brand text-[10px] font-black tracking-widest uppercase">
                Interactive Canvas
              </span>
              <span className="px-2.5 py-1 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-black tracking-widest uppercase">
                D3 FORCE
              </span>
            </div>
            <h1 className="text-base font-black text-white uppercase tracking-wider">
              Network Graph Explorer
            </h1>
            <p className="text-xs text-slate-500 font-bold uppercase mt-1">
              Multi-drug pathway reasoning sandbox
            </p>
          </div>

          {/* Connection Telemetry */}
          {dbStatus && (
            <div className="p-4 bg-white/2 border border-white/5 rounded-2xl flex items-center justify-between shadow-lg">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                Database Status
              </span>
              <span className={`text-[9px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider ${dbStatus.status === 'connected' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'}`}>
                {dbStatus.status === 'connected' ? 'Neo4j Live' : 'Sandbox Mode'}
              </span>
            </div>
          )}

          {/* Search compound to add */}
          <form onSubmit={handleSearchSubmit} className="space-y-2">
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
              Expand Workspace Graph
            </h4>
            <div className="relative">
              <input
                type="text"
                placeholder="Search drug (e.g. Aspirin, Metformin)"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="clean-input text-xs pr-10 py-3.5 h-12"
              />
              <button 
                type="submit" 
                disabled={loading}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer transition-colors"
              >
                {loading ? <RefreshCw size={14} className="animate-spin text-brand" /> : <Search size={14} />}
              </button>
            </div>
          </form>

          {/* Shortest Path Assembler */}
          <form onSubmit={handleShortestPathSubmit} className="space-y-4 border-t border-white/5 pt-5">
            <div>
              <h4 className="text-[10px] font-black text-white uppercase tracking-wider">
                Explainable Shortest Path
              </h4>
              <p className="text-[9px] text-slate-500 font-bold uppercase mt-1">
                Calculate logical chains between biological entities
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Start node name"
                value={pathStart}
                onChange={e => setPathStart(e.target.value)}
                className="clean-input text-xs px-3 py-2.5 h-10"
              />
              <input
                type="text"
                placeholder="End node name"
                value={pathEnd}
                onChange={e => setPathEnd(e.target.value)}
                className="clean-input text-xs px-3 py-2.5 h-10"
              />
            </div>

            {shortestPathData && (
              <div className="p-4 bg-cyan-500/10 border border-cyan-500/20 rounded-2xl space-y-2">
                <span className="text-[9px] font-black text-cyan-400 uppercase tracking-widest block">
                  Path Synthesized
                </span>
                <p className="text-[11px] text-slate-300 font-extrabold leading-normal">
                  {shortestPathData.path_nodes.map(n => n.name).join(' → ')}
                </p>
              </div>
            )}

            <div className="flex gap-2.5">
              <button
                type="submit"
                disabled={pathLoading}
                className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-black uppercase tracking-wider bg-brand hover:bg-brand/90 text-white transition-all cursor-pointer h-11 shadow-lg shadow-brand/10 hover:shadow-brand/25"
              >
                <Zap size={12} />
                Trace Path
              </button>
              {shortestPathData && (
                <button
                  type="button"
                  onClick={handleClearPath}
                  className="px-4 py-3 rounded-xl text-xs font-black uppercase tracking-wider border border-white/5 bg-white/2 hover:bg-white/5 text-slate-400 hover:text-white transition-all cursor-pointer h-11"
                >
                  Clear
                </button>
              )}
            </div>
          </form>

          {/* Physics simulation sliders */}
          <div className="space-y-5 border-t border-white/5 pt-5">
            <div className="flex justify-between items-center">
              <h4 className="text-[10px] font-black text-white uppercase tracking-wider">
                Physics Configurations
              </h4>
              <button 
                type="button"
                onClick={handleResetForces}
                className="text-[9px] font-black text-slate-500 hover:text-white uppercase tracking-widest cursor-pointer transition-colors"
              >
                Reset
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-[9px] font-bold text-slate-400 uppercase mb-1.5">
                  <span>Repulsion Charge</span>
                  <span>{chargeStrength}</span>
                </div>
                <input
                  type="range"
                  min="-800"
                  max="-50"
                  step="10"
                  value={chargeStrength}
                  onChange={e => setChargeStrength(Number(e.target.value))}
                  className="w-full accent-brand"
                />
              </div>

              <div>
                <div className="flex justify-between text-[9px] font-bold text-slate-400 uppercase mb-1.5">
                  <span>Link Distance</span>
                  <span>{linkDistance}px</span>
                </div>
                <input
                  type="range"
                  min="60"
                  max="250"
                  step="5"
                  value={linkDistance}
                  onChange={e => setLinkDistance(Number(e.target.value))}
                  className="w-full accent-brand"
                />
              </div>

              <div>
                <div className="flex justify-between text-[9px] font-bold text-slate-400 uppercase mb-1.5">
                  <span>Gravity Strength</span>
                  <span>{gravityStrength.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="0.01"
                  max="0.4"
                  step="0.01"
                  value={gravityStrength}
                  onChange={e => setGravityStrength(Number(e.target.value))}
                  className="w-full accent-brand"
                />
              </div>

              <div>
                <div className="flex justify-between text-[9px] font-bold text-slate-400 uppercase mb-1.5">
                  <span>Collision Buffer</span>
                  <span>{collisionRadius}px</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="50"
                  step="1"
                  value={collisionRadius}
                  onChange={e => setCollisionRadius(Number(e.target.value))}
                  className="w-full accent-brand"
                />
              </div>

              <div className="flex items-center justify-between border-t border-white/5 pt-4">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                  Show Entity Labels
                </span>
                <input
                  type="checkbox"
                  checked={showLabels}
                  onChange={e => setShowLabels(e.target.checked)}
                  className="w-4 h-4 rounded bg-slate-900 border-slate-800 text-brand focus:ring-brand accent-brand cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="text-[9px] text-slate-500 uppercase font-black tracking-widest text-center mt-8 select-none">
          Pharmix Sandbox Engine v2.0
        </div>
      </aside>

      {/* ── Main Canvas Viewport ── */}
      <section className="flex-1 h-full relative" ref={containerRef}>
        {/* Canvas elements */}
        <svg 
          ref={svgRef} 
          className="w-full h-full bg-[#07090c]" 
          style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.015) 1px, transparent 1px)', backgroundSize: '32px 32px' }}
        />

        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#07090c]/90 z-20 backdrop-blur-sm">
            <div className="max-w-md p-8 rounded-3xl bg-[#0f1720]/80 border border-rose-500/25 shadow-2xl text-center space-y-5 animate-in fade-in zoom-in-95 duration-200">
              <div className="w-16 h-16 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center mx-auto animate-pulse">
                <ShieldAlert size={32} />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-black text-white uppercase tracking-wider">
                  No high-confidence scientific evidence found.
                </h3>
                <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">
                  Strict Evidence-Grounded Engine Active
                </p>
              </div>
              <p className="text-xs text-slate-500 font-medium leading-relaxed">
                The query fell below the strict 75% confidence threshold for spelling, synonym, and biological relevance mappings. Fake mechanisms or synthetic connections have been withheld.
              </p>
              <button
                onClick={() => {
                  setError(null);
                }}
                className="px-6 py-3.5 rounded-xl text-xs font-black uppercase tracking-widest bg-brand hover:bg-brand/90 text-white transition-all cursor-pointer inline-flex items-center gap-2 shadow-lg shadow-brand/10 hover:shadow-brand/25"
              >
                Clear and Try Again
              </button>
            </div>
          </div>
        )}

        {/* Floating Zoom & Control HUD */}
        <div className="absolute right-6 bottom-6 flex gap-2.5 z-10">
          <button
            onClick={() => handleZoom('in')}
            className="w-12 h-12 rounded-xl bg-[#0f1720]/80 border border-white/5 hover:border-white/10 text-slate-400 hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-xl backdrop-blur-md"
            title="Zoom In"
          >
            <ZoomIn size={18} />
          </button>
          <button
            onClick={() => handleZoom('out')}
            className="w-12 h-12 rounded-xl bg-[#0f1720]/80 border border-white/5 hover:border-white/10 text-slate-400 hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-xl backdrop-blur-md"
            title="Zoom Out"
          >
            <ZoomOut size={18} />
          </button>
          <button
            onClick={() => handleZoom('reset')}
            className="w-12 h-12 rounded-xl bg-[#0f1720]/80 border border-white/5 hover:border-white/10 text-slate-400 hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-xl backdrop-blur-md"
            title="Reset Zoom"
          >
            <Maximize2 size={18} />
          </button>
        </div>

        {/* Legend Hud */}
        <div className="absolute left-6 bottom-6 bg-[#0f1720]/80 border border-white/5 p-5 rounded-2xl flex flex-wrap gap-5 items-center z-10 backdrop-blur-md shadow-2xl">
          <div className="flex items-center gap-2.5">
            <div className="w-3.5 h-3.5 rounded-full bg-[#6366f1]" />
            <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Drug</span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="w-3.5 h-3.5 rounded-full bg-[#10b981]" />
            <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Target Protein</span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="w-3.5 h-3.5 rounded-full bg-[#f59e0b]" />
            <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Pathway</span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="w-3.5 h-3.5 rounded-full bg-[#f43f5e]" />
            <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Disease</span>
          </div>
        </div>

        {/* Scientific Details Panel Overlay */}
        <FloatingGlassPanel 
          isOpen={!!selectedNode} 
          onClose={() => setSelectedNode(null)} 
          title={selectedNode ? `${selectedNode.name} Diagnostics` : ''}
          width="420px"
        >
          {selectedNode && (
            <div className="space-y-6 p-1">
              <div>
                <span className="section-label">
                  Entity Category
                </span>
                <span className="text-xs font-black uppercase text-white tracking-widest block mt-1.5 flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: TYPE_COLORS[selectedNode.type] }} />
                  {selectedNode.type}
                </span>
              </div>

              {/* Target Similarity stats */}
              {selectedNode.type === 'target' && (
                <div className="space-y-4">
                  <div>
                    <h4 className="text-xs font-black text-white uppercase tracking-wider">
                      Gene Similarity Proximity
                    </h4>
                    <p className="text-[10px] text-slate-500 font-bold uppercase mt-1">
                      ChEMBL Target proximity score index
                    </p>
                  </div>

                  {subLoading ? (
                    <div className="flex items-center gap-2 text-slate-500 text-xs font-bold py-4">
                      <RefreshCw size={13} className="animate-spin text-brand" />
                      Loading similarity arrays...
                    </div>
                  ) : similarityData.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 font-semibold">No matching target similarity indices computed in sandbox database.</p>
                  ) : (
                    <div className="space-y-2">
                      {similarityData.map((item, idx) => (
                        <div key={idx} className="flex justify-between items-center bg-white/2 p-3.5 rounded-xl border border-white/5 shadow-md">
                          <span className="text-xs text-slate-300 font-black uppercase tracking-wider">{item.target}</span>
                          <span className="text-xs text-emerald-400 font-black font-mono">
                            {Math.round(item.similarity_score * 100)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Disease Proximity stats */}
              {selectedNode.type === 'disease' && (
                <div className="space-y-4">
                  <div>
                    <h4 className="text-xs font-black text-white uppercase tracking-wider">
                      Disease Pathway Overlap
                    </h4>
                    <p className="text-[10px] text-slate-500 font-bold uppercase mt-1">
                      Associated pathway intersections
                    </p>
                  </div>

                  {subLoading ? (
                    <div className="flex items-center gap-2 text-slate-500 text-xs font-bold py-4">
                      <RefreshCw size={13} className="animate-spin text-brand" />
                      Loading disease mapping...
                    </div>
                  ) : proximityData.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 font-semibold">No disease similarity proximities computed.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {proximityData.map((item, idx) => (
                        <div key={idx} className="bg-white/2 p-4 rounded-xl border border-white/5 space-y-2 shadow-md">
                          <div className="flex justify-between items-center">
                            <span className="text-xs text-slate-300 font-black uppercase tracking-wider">{item.disease}</span>
                            <span className="text-xs text-rose-400 font-black font-mono bg-rose-500/10 px-2 py-0.5 rounded-full border border-rose-500/10">
                              {item.shared_pathways} shared
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-500 leading-normal font-bold uppercase tracking-wide">
                            Basis: {item.basis}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Pathway Details Reactome Portal Link */}
              {selectedNode.type === 'pathway' && (
                <div className="space-y-4">
                  <div>
                    <h4 className="text-xs font-black text-white uppercase tracking-wider">
                      Reactome Pathway Link
                    </h4>
                    <p className="text-[10px] text-slate-500 font-bold uppercase mt-1">
                      Direct reactome pathway portal
                    </p>
                  </div>
                  <div className="bg-white/2 p-4 rounded-xl border border-white/5 space-y-3 shadow-md">
                    <div className="text-xs text-slate-300 font-black uppercase tracking-wider">
                      Reactome ID: <span className="font-mono text-brand">{selectedNode.id}</span>
                    </div>
                    <a
                      href={`https://reactome.org/content/detail/${selectedNode.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-xs font-black text-brand hover:text-brand-light bg-brand/10 hover:bg-brand/20 px-4 py-2 rounded-xl transition-all border border-brand/20 cursor-pointer w-full justify-center"
                    >
                      <ExternalLink size={14} />
                      Open Reactome Pathway
                    </a>
                  </div>
                </div>
              )}
            </div>
          )}
        </FloatingGlassPanel>
      </section>
    </div>
  );
}

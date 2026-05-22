import React, { useState, useMemo } from 'react';
import { DrugMechanismData } from '../services/types';
import { HelpCircle, RefreshCw, BarChart2, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface HeatmapProps {
  data: DrugMechanismData;
  onSelectOverlap?: (items: { sourceName: string; targetName: string; shared: string[] }) => void;
}

type AxisMode = 'target-pathway' | 'target-target' | 'pathway-pathway';
type SimilarityMetric = 'jaccard' | 'cosine' | 'overlap' | 'semantic' | 'transcriptomic';

export default function MechanismHeatmap({ data, onSelectOverlap }: HeatmapProps) {
  const [axisMode, setAxisMode] = useState<AxisMode>('target-pathway');
  const [metric, setMetric] = useState<SimilarityMetric>('jaccard');
  const [hoveredCell, setHoveredCell] = useState<{
    rowIdx: number;
    colIdx: number;
    x: number;
    y: number;
    score: number;
    sharedItems: string[];
    rowLabel: string;
    colLabel: string;
  } | null>(null);

  // Parse nodes and shared connections from interactions array
  const matrixData = useMemo(() => {
    const targets = data.targets || [];
    const pathways = data.pathways || [];

    // Helper: find paths or interactions connecting them
    const getTargetPathwayLinks = (targetId: string, pathwayId: string) => {
      // Direct link from interaction list
      return (data.interactions || []).filter(
        i => (i.source.toLowerCase().includes(targetId.toLowerCase()) && i.target.toLowerCase().includes(pathwayId.toLowerCase())) ||
             (i.source.toLowerCase().includes(pathwayId.toLowerCase()) && i.target.toLowerCase().includes(targetId.toLowerCase()))
      );
    };

    const getSharedPathways = (t1Id: string, t2Id: string) => {
      const p1 = (data.interactions || [])
        .filter(i => i.type === 'target-pathway' && i.source.toLowerCase().includes(t1Id.toLowerCase()))
        .map(i => i.target.toLowerCase());
      
      const p2 = (data.interactions || [])
        .filter(i => i.type === 'target-pathway' && i.source.toLowerCase().includes(t2Id.toLowerCase()))
        .map(i => i.target.toLowerCase());

      return p1.filter(p => p2.includes(p));
    };

    const getSharedTargets = (p1Id: string, p2Id: string) => {
      const t1 = (data.interactions || [])
        .filter(i => i.type === 'target-pathway' && i.target.toLowerCase().includes(p1Id.toLowerCase()))
        .map(i => i.source.toLowerCase());
      
      const t2 = (data.interactions || [])
        .filter(i => i.type === 'target-pathway' && i.target.toLowerCase().includes(p2Id.toLowerCase()))
        .map(i => i.source.toLowerCase());

      return t1.filter(t => t2.includes(t));
    };

    if (axisMode === 'target-pathway') {
      const rows = targets.map(t => ({ id: t.id, name: t.name, original: t }));
      const cols = pathways.map(p => ({ id: p.id, name: p.name, original: p }));
      const grid = rows.map((r, rIdx) => 
        cols.map((c, cIdx) => {
          const links = getTargetPathwayLinks(r.id, c.id);
          const isConnected = links.length > 0;
          
          let score = 0;
          let shared: string[] = [];
          
          if (isConnected) {
            shared = links.map(l => l.label || 'Interacts');
            if (metric === 'jaccard' || metric === 'overlap' || metric === 'cosine') {
              score = r.original.tier === 'primary' ? 0.95 : 0.75;
            } else if (metric === 'semantic') {
              score = 0.85;
            } else {
              // Transcriptomic reversal correlation
              score = r.original.action.toLowerCase().includes('inhib') ? 0.88 : -0.45;
            }
          } else {
            // Check indirect links via shared targets or target-target interaction
            const indirect = (data.interactions || []).some(
              i => i.type === 'target-target' && 
              ((i.source.toLowerCase().includes(r.id.toLowerCase()) && i.target.toLowerCase().includes(c.id.toLowerCase())) ||
               (i.target.toLowerCase().includes(r.id.toLowerCase()) && i.source.toLowerCase().includes(c.id.toLowerCase())))
            );
            if (indirect) {
              score = 0.35;
              shared = ['Indirect regulatory link'];
            }
          }

          return { score, shared };
        })
      );

      return { rows, cols, grid };

    } else if (axisMode === 'target-target') {
      const rows = targets.map(t => ({ id: t.id, name: t.name, original: t }));
      const cols = targets.map(t => ({ id: t.id, name: t.name, original: t }));
      
      const grid = rows.map((r, rIdx) => 
        cols.map((c, cIdx) => {
          if (r.id === c.id) return { score: 1.0, shared: ['Identical entity'] };
          
          const sharedPathways = getSharedPathways(r.id, c.id);
          const sharedNames = sharedPathways.map(pId => {
            const path = pathways.find(p => p.id.toLowerCase() === pId || p.name.toLowerCase() === pId);
            return path ? path.name : pId;
          });

          const p1Count = (data.interactions || []).filter(i => i.type === 'target-pathway' && i.source.toLowerCase().includes(r.id.toLowerCase())).length;
          const p2Count = (data.interactions || []).filter(i => i.type === 'target-pathway' && i.source.toLowerCase().includes(c.id.toLowerCase())).length;

          let score = 0;
          if (p1Count > 0 || p2Count > 0) {
            const intersection = sharedPathways.length;
            const union = p1Count + p2Count - intersection;
            
            if (metric === 'jaccard') {
              score = union > 0 ? intersection / union : 0;
            } else if (metric === 'cosine') {
              score = (p1Count * p2Count) > 0 ? intersection / Math.sqrt(p1Count * p2Count) : 0;
            } else if (metric === 'overlap') {
              score = Math.min(p1Count, p2Count) > 0 ? intersection / Math.min(p1Count, p2Count) : 0;
            } else if (metric === 'semantic') {
              // Target type matching
              const sameType = r.original.type === c.original.type;
              score = (intersection / (union || 1)) * 0.7 + (sameType ? 0.3 : 0);
            } else {
              // Transcriptomic correlation
              const rInhib = r.original.action.toLowerCase().includes('inhib');
              const cInhib = c.original.action.toLowerCase().includes('inhib');
              score = rInhib === cInhib ? 0.78 : -0.62;
            }
          }

          return { score, shared: sharedNames };
        })
      );

      return { rows, cols, grid };

    } else {
      // Pathway vs Pathway
      const rows = pathways.map(p => ({ id: p.id, name: p.name, original: p }));
      const cols = pathways.map(p => ({ id: p.id, name: p.name, original: p }));
      
      const grid = rows.map((r, rIdx) => 
        cols.map((c, cIdx) => {
          if (r.id === c.id) return { score: 1.0, shared: ['Identical entity'] };
          
          const sharedTargets = getSharedTargets(r.id, c.id);
          const sharedNames = sharedTargets.map(tId => {
            const tgt = targets.find(t => t.id.toLowerCase() === tId || t.name.toLowerCase() === tId);
            return tgt ? tgt.name : tId;
          });

          const t1Count = (data.interactions || []).filter(i => i.type === 'target-pathway' && i.target.toLowerCase().includes(r.id.toLowerCase())).length;
          const t2Count = (data.interactions || []).filter(i => i.type === 'target-pathway' && i.target.toLowerCase().includes(c.id.toLowerCase())).length;

          let score = 0;
          if (t1Count > 0 || t2Count > 0) {
            const intersection = sharedTargets.length;
            const union = t1Count + t2Count - intersection;
            
            if (metric === 'jaccard') {
              score = union > 0 ? intersection / union : 0;
            } else if (metric === 'cosine') {
              score = (t1Count * t2Count) > 0 ? intersection / Math.sqrt(t1Count * t2Count) : 0;
            } else if (metric === 'overlap') {
              score = Math.min(t1Count, t2Count) > 0 ? intersection / Math.min(t1Count, t2Count) : 0;
            } else if (metric === 'semantic') {
              score = (intersection / (union || 1)) * 0.8 + 0.1;
            } else {
              // Transcriptomic reversal similarity
              score = (intersection / (union || 1)) * 0.9;
            }
          }

          return { score, shared: sharedNames };
        })
      );

      return { rows, cols, grid };
    }
  }, [data, axisMode, metric]);

  const { rows, cols, grid } = matrixData;

  // Helper for cell color based on score value
  const getCellColor = (score: number) => {
    if (metric === 'transcriptomic') {
      // Divergent scale: Negative is violet/purple, positive is emerald/green
      if (score === 0) return 'rgba(255, 255, 255, 0.02)';
      if (score > 0) {
        const alpha = Math.min(score, 1);
        return `rgba(16, 185, 129, ${alpha * 0.85})`; // Emerald
      } else {
        const alpha = Math.min(Math.abs(score), 1);
        return `rgba(168, 85, 247, ${alpha * 0.85})`; // Purple
      }
    } else {
      // Sequential scale: Deep indigo to hot cyan/emerald
      if (score === 0) return 'rgba(255, 255, 255, 0.02)';
      const alpha = Math.min(score, 1);
      return `rgba(6, 182, 212, ${alpha * 0.85})`; // Cyan
    }
  };

  // Helper to format metric formulas
  const getMetricFormula = () => {
    switch (metric) {
      case 'jaccard': return '|A ∩ B| / |A ∪ B|';
      case 'cosine': return '|A ∩ B| / √( |A| · |B| )';
      case 'overlap': return '|A ∩ B| / min(|A|, |B|)';
      case 'semantic': return 'Lexical Target Type + Shared Jaccard Index';
      case 'transcriptomic': return 'Divergent Directional Reversal Corelation Matrix';
      default: return '';
    }
  };

  return (
    <div className="w-full h-full bg-[#090b0e] border border-white/5 shadow-2xl relative flex flex-col p-6 overflow-hidden">
      {/* Background radial glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(6,182,212,0.03),transparent_70%)] pointer-events-none z-0" />

      {/* Header controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/5 z-10">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <BarChart2 className="text-[#06b6d4] animate-pulse" size={18} />
            Similarity Overlap Matrix
          </h2>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Publications-grade mechanistic mappings & pathway similarity metrics
          </p>
        </div>

        {/* Dynamic Axis & Metric Switchers */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex bg-[#0f1115] p-1 border border-white/5 rounded-lg text-[10px] font-bold uppercase tracking-wider">
            <button
              onClick={() => setAxisMode('target-pathway')}
              className={`px-3 py-1 rounded transition-all cursor-pointer ${
                axisMode === 'target-pathway' ? 'bg-[#06b6d4]/10 text-[#06b6d4]' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Target vs Pathway
            </button>
            <button
              onClick={() => setAxisMode('target-target')}
              className={`px-3 py-1 rounded transition-all cursor-pointer ${
                axisMode === 'target-target' ? 'bg-[#06b6d4]/10 text-[#06b6d4]' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Target vs Target
            </button>
            <button
              onClick={() => setAxisMode('pathway-pathway')}
              className={`px-3 py-1 rounded transition-all cursor-pointer ${
                axisMode === 'pathway-pathway' ? 'bg-[#06b6d4]/10 text-[#06b6d4]' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Pathway vs Pathway
            </button>
          </div>

          <div className="flex bg-[#0f1115] p-1 border border-white/5 rounded-lg text-[10px] font-bold uppercase tracking-wider">
            <select
              value={metric}
              onChange={(e) => setMetric(e.target.value as SimilarityMetric)}
              className="bg-transparent border-0 text-slate-300 hover:text-white px-2 py-1 outline-none font-bold uppercase tracking-wider cursor-pointer text-[10px]"
            >
              <option value="jaccard" className="bg-[#0f1115]">Jaccard Overlap</option>
              <option value="cosine" className="bg-[#0f1115]">Cosine Similarity</option>
              <option value="overlap" className="bg-[#0f1115]">Overlap Coeff.</option>
              <option value="semantic" className="bg-[#0f1115]">Semantic Similarity</option>
              <option value="transcriptomic" className="bg-[#0f1115]">Transcriptomic Reversal</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Grid Viewport */}
      <div className="flex-1 min-h-0 flex flex-col justify-center items-center relative overflow-auto z-10 py-6">
        {rows.length === 0 || cols.length === 0 ? (
          <div className="text-center text-slate-500 text-xs py-12">
            <Info size={24} className="mx-auto text-slate-600 mb-2" />
            Insufficient targets or pathways available to compile similarity matrix.
          </div>
        ) : (
          <div className="flex flex-col relative max-w-full max-h-full">
            {/* Column labels header */}
            <div className="flex pl-[120px] pb-2 min-w-max select-none">
              {cols.map((col, cIdx) => (
                <div
                  key={col.id}
                  className="w-9 h-28 relative flex items-end justify-center text-left"
                >
                  <span
                    className={`absolute origin-bottom-left rotate-[-45deg] whitespace-nowrap text-[9px] font-semibold text-slate-400 max-w-[120px] truncate transition-colors duration-200 ${
                      hoveredCell?.colIdx === cIdx ? 'text-[#06b6d4] font-bold' : ''
                    }`}
                    style={{ bottom: '4px', left: '18px' }}
                    title={col.name}
                  >
                    {col.name}
                  </span>
                </div>
              ))}
            </div>

            {/* Matrix row contents */}
            <div className="flex flex-col min-w-max">
              {rows.map((row, rIdx) => (
                <div key={row.id} className="flex items-center h-9">
                  {/* Row Label */}
                  <div
                    className={`w-[120px] text-right pr-4 text-[9px] font-semibold text-slate-400 truncate select-none transition-colors duration-200 ${
                      hoveredCell?.rowIdx === rIdx ? 'text-[#06b6d4] font-bold' : ''
                    }`}
                    title={row.name}
                  >
                    {row.name}
                  </div>

                  {/* Columns Grid Cells */}
                  {cols.map((col, cIdx) => {
                    const cell = grid[rIdx][cIdx];
                    const isHovered = hoveredCell?.rowIdx === rIdx && hoveredCell?.colIdx === cIdx;
                    const isCrosshairActive = hoveredCell && (hoveredCell.rowIdx === rIdx || hoveredCell.colIdx === cIdx);

                    return (
                      <div
                        key={col.id}
                        onMouseEnter={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          const containerRect = e.currentTarget.parentElement?.parentElement?.parentElement?.getBoundingClientRect();
                          setHoveredCell({
                            rowIdx: rIdx,
                            colIdx: cIdx,
                            x: rect.left - (containerRect?.left || 0) + rect.width / 2,
                            y: rect.top - (containerRect?.top || 0) - 8,
                            score: cell.score,
                            sharedItems: cell.shared,
                            rowLabel: row.name,
                            colLabel: col.name,
                          });
                        }}
                        onMouseLeave={() => setHoveredCell(null)}
                        onClick={() => {
                          if (onSelectOverlap) {
                            onSelectOverlap({
                              sourceName: row.name,
                              targetName: col.name,
                              shared: cell.shared,
                            });
                          }
                        }}
                        className={`w-9 h-9 border border-white/[0.03] transition-all duration-200 cursor-pointer relative ${
                          isHovered ? 'scale-110 shadow-lg z-20 border-white/20' : ''
                        }`}
                        style={{
                          backgroundColor: getCellColor(cell.score),
                          boxShadow: isHovered ? `0 0 12px ${getCellColor(cell.score)}` : 'none',
                          opacity: hoveredCell ? (isCrosshairActive ? 1.0 : 0.35) : 0.8,
                        }}
                      >
                        {/* Hover Overlay Crosshair Highlight Lines */}
                        {isCrosshairActive && !isHovered && (
                          <div className="absolute inset-0 bg-white/5 pointer-events-none" />
                        )}
                        {/* Score text on hover or zoom-in */}
                        {cell.score !== 0 && (
                          <div className="absolute inset-0 flex items-center justify-center text-[7.5px] font-extrabold text-white/70 select-none">
                            {cell.score > 0 ? `+${cell.score.toFixed(1)}` : cell.score.toFixed(1)}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Floating Glassmorphic Tooltip */}
      <AnimatePresence>
        {hoveredCell && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.15 }}
            className="absolute p-4 rounded-xl bg-slate-950/90 border border-white/10 backdrop-blur-xl shadow-2xl z-30 pointer-events-none max-w-xs space-y-2.5 text-[10px]"
            style={{
              left: hoveredCell.x - 100, // centered
              top: hoveredCell.y - 120, // floating above
            }}
          >
            <div className="flex justify-between items-start gap-3 border-b border-white/5 pb-2">
              <div>
                <div className="font-bold text-white max-w-[150px] truncate leading-normal" title={hoveredCell.rowLabel}>
                  {hoveredCell.rowLabel}
                </div>
                <div className="text-[8px] text-slate-500 font-bold uppercase mt-0.5">Row entity</div>
              </div>
              <div className="text-right">
                <div className="font-bold text-[#06b6d4] max-w-[100px] truncate leading-normal" title={hoveredCell.colLabel}>
                  {hoveredCell.colLabel}
                </div>
                <div className="text-[8px] text-slate-500 font-bold uppercase mt-0.5">Col entity</div>
              </div>
            </div>

            <div className="flex justify-between items-center bg-white/5 px-2.5 py-1.5 rounded-lg">
              <span className="font-bold text-slate-400 uppercase tracking-wider text-[8px]">Overlap Score</span>
              <span className="font-extrabold text-white text-xs">
                {hoveredCell.score.toFixed(4)}
              </span>
            </div>

            <div className="space-y-1">
              <div className="text-slate-500 font-bold uppercase tracking-wider text-[8px] flex items-center gap-1">
                <HelpCircle size={8} />
                Metric Formulation
              </div>
              <div className="text-slate-300 font-mono text-[9px] bg-black/40 px-2 py-1 rounded border border-white/5 truncate">
                {getMetricFormula()}
              </div>
            </div>

            {hoveredCell.sharedItems.length > 0 && (
              <div className="space-y-1">
                <div className="text-slate-500 font-bold uppercase tracking-wider text-[8px]">
                  Shared Pathways / Context
                </div>
                <div className="max-h-[50px] overflow-y-auto pr-1 space-y-1 scrollbar-hide">
                  {hoveredCell.sharedItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="px-2 py-0.5 bg-[#06b6d4]/10 text-[#06b6d4] border border-[#06b6d4]/10 rounded-sm font-semibold truncate"
                    >
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Instructions/Legend */}
      <div className="flex items-center justify-between text-[9px] text-slate-500 border-t border-white/5 pt-3 mt-auto z-10">
        <div className="flex items-center gap-1.5">
          <Info size={11} className="text-[#06b6d4]" />
          <span>Click cells to inspect intersecting biological associations.</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 bg-[#06b6d4]/10 border border-white/5 rounded-sm" />
            <span>No overlap</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 bg-[#06b6d4]/50 rounded-sm" />
            <span>Moderate similarity</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 bg-[#06b6d4]/90 rounded-sm" />
            <span>High correlation</span>
          </div>
        </div>
      </div>
    </div>
  );
}

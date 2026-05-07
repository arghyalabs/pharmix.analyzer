import React, { useState, useMemo } from 'react';
import { DrugMechanismData, Node } from '../services/types';
import { Activity, Target, GitBranch, AlertCircle, ArrowRight } from 'lucide-react';

interface FlowProps {
  data: DrugMechanismData;
  onNodeClick: (node: Node) => void;
}

export default function MechanismFlow({ data, onNodeClick }: FlowProps) {
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);

  // Parse nodes and connections for the cascade view
  const { nodes, links } = useMemo(() => {
    // 1. Create standardized node objects
    const drugNode: Node = { id: `drug-${data.drugName}`, name: data.drugName, type: 'drug' };
    const targets: Node[] = data.targets.map(t => ({ id: `target-${t.id}`, name: t.name, type: 'target', tier: t.tier }));
    const pathways: Node[] = data.pathways.map(p => ({ id: `pathway-${p.id}`, name: p.name, type: 'pathway' }));
    const diseases: Node[] = data.diseases.map(d => ({ id: `disease-${d.id}`, name: d.name, type: 'disease' }));

    // 2. Map all relationships based on the provided interactions array
    const allLinks: {source: string, target: string}[] = [];
    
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

      switch (interaction.type) {
        case 'drug-target':
          src = drugNode.id;
          tgt = resolveId(data.targets, 'target', interaction.target);
          break;
        case 'target-target':
          src = resolveId(data.targets, 'target', interaction.source);
          tgt = resolveId(data.targets, 'target', interaction.target);
          break;
        case 'target-pathway':
          src = resolveId(data.targets, 'target', interaction.source);
          tgt = resolveId(data.pathways, 'pathway', interaction.target);
          break;
        case 'pathway-disease':
          src = resolveId(data.pathways, 'pathway', interaction.source);
          tgt = resolveId(data.diseases, 'disease', interaction.target);
          break;
      }

      if (src && tgt) {
        // Prevent duplicate links
        if (!allLinks.some(l => l.source === src && l.target === tgt)) {
          allLinks.push({ source: src, target: tgt });
        }
      }
    });

    // Fallback drug-target links if LLM missed them in interactions array
    if (allLinks.filter(l => l.source === drugNode.id).length === 0) {
       data.targets.forEach(t => {
         allLinks.push({ source: drugNode.id, target: `target-${t.id}` });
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

  // Compute active pathway highlights based on hovered element using a bidirectional breadth-first search
  const connectedNodes = useMemo(() => {
    if (!hoveredNode) return new Set<string>();
    
    const connected = new Set<string>();
    connected.add(hoveredNode);
    
    const queue = [hoveredNode];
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
  }, [hoveredNode, links]);

  const isFaded = (nodeId: string) => hoveredNode && !connectedNodes.has(nodeId);
  const isDirectlyConnected = (nodeA: string, nodeB: string) => {
     return links.some(l => (l.source === nodeA && l.target === nodeB) || (l.target === nodeA && l.source === nodeB));
  };

  const renderColumn = (
    title: string, 
    icon: React.ReactNode, 
    items: Node[], 
    colorClass: string, 
    bgHeaderClass: string
  ) => (
    <div className="flex-1 flex flex-col h-full min-w-0 border-r border-white/5 last:border-r-0">
      <div className={`p-4 border-b border-white/5 flex items-center gap-2 ${bgHeaderClass}`}>
        {icon}
        <h3 className="font-semibold text-sm text-slate-200">{title}</h3>
        <span className="ml-auto bg-black/20 text-xs py-0.5 px-2 rounded-full text-slate-400 font-medium">
          {items.length}
        </span>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-hide relative">
        {items.map(node => {
          const faded = isFaded(node.id);
          const active = hoveredNode === node.id;
          const directlyConnected = hoveredNode && active === false && isDirectlyConnected(hoveredNode, node.id);

          return (
            <div
              key={node.id}
              onClick={() => onNodeClick(node)}
              onMouseEnter={() => setHoveredNode(node.id)}
              onMouseLeave={() => setHoveredNode(null)}
              className={`
                clean-card p-3 cursor-pointer transition-all duration-300 ease-in-out border-l-4 
                hover:-translate-y-0.5
                ${colorClass} 
                ${faded ? 'opacity-20 scale-[0.98] grayscale select-none' : 'opacity-100 shadow-md'}
                ${active ? 'ring-2 ring-white/20 translate-x-1 shadow-lg' : ''}
              `}
            >
              <div className="flex justify-between items-start gap-2">
                 <div className="font-semibold text-sm text-slate-200 leading-tight overflow-hidden break-words">{node.name}</div>
                 {directlyConnected && (
                    <ArrowRight size={14} className="opacity-50 shrink-0 mt-0.5" />
                 )}
              </div>
              
              {node.tier && (
                <div className="mt-2 flex items-center">
                  <span className="text-[9px] px-1.5 py-0.5 bg-black/20 rounded uppercase font-bold text-slate-400">
                    {node.tier} Target
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="w-full h-full flex bg-[#0f1115] overflow-hidden dot-bg absolute inset-0">
       {renderColumn(
         "Agent", 
         <Activity size={16} className="text-[#6366f1]"/>, 
         nodes.drug, 
         "border-l-[#6366f1] hover:bg-[#6366f1]/5", 
         "bg-[#6366f1]/5"
       )}
       {renderColumn(
         "Drug Targets", 
         <Target size={16} className="text-[#10b981]"/>, 
         nodes.target, 
         "border-l-[#10b981] hover:bg-[#10b981]/5", 
         "bg-[#10b981]/5"
       )}
       {renderColumn(
         "Biological Pathways", 
         <GitBranch size={16} className="text-[#f59e0b]"/>, 
         nodes.pathway, 
         "border-l-[#f59e0b] hover:bg-[#f59e0b]/5", 
         "bg-[#f59e0b]/5"
       )}
       {renderColumn(
         "Clinical Diseases", 
         <AlertCircle size={16} className="text-[#f43f5e]"/>, 
         nodes.disease, 
         "border-l-[#f43f5e] hover:bg-[#f43f5e]/5", 
         "bg-[#f43f5e]/5"
       )}

      {/* Floating Instructions */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 px-4 py-2 bg-slate-900/80 backdrop-blur rounded-full border border-white/10 text-xs font-medium text-slate-400 shadow-xl pointer-events-none flex items-center gap-2">
        <Activity size={14} className="opacity-50"/>
        Hover over any card to view its mechanisitic cascade path
      </div>
    </div>
  );
}

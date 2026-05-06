import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { Character, Relationship, WorldState } from '../types';
import { cn } from '../utils';

interface NetworkGraphProps {
  characters: Character[];
  factions: { id: string, name: string }[];
  onSelectCharacter: (char: Character) => void;
}

interface Node extends d3.SimulationNodeDatum {
  id: string;
  name: string;
  realmIdx: number;
  factionId?: string;
  type: 'character';
}

interface Link extends d3.SimulationLinkDatum<Node> {
  source: string | Node;
  target: string | Node;
  type: Relationship['type'];
  favor: number;
}

const getRelationDescription = (type: Relationship['type'], favor: number) => {
  if (type === 'Nemesis') return "A deep-seated hatred fueled by past grievances. They seek each other's ruin.";
  if (type === 'Rival') return "A fierce competition for resources and renown. Each push the other to greater heights.";
  if (type === 'Master' || type === 'Disciple') return "A sacred bond of teaching and legacy. One guides, the other follows.";
  if (type === 'Friend') {
    if (favor > 80) return "An unbreakable bond of brotherhood, forged in the fires of shared hardship.";
    return "A rare bond of trust in a world of betrayal. They watch each other's backs.";
  }
  if (favor < -10) return "Tensions simmer beneath the surface. Misunderstandings have soured their meeting.";
  if (favor > 10) return "A positive impression has been made. There is potential for friendship.";
  return "Fates that have crossed briefly. Neither friend nor foe, merely witnesses to each other's journey.";
};

export const NetworkGraph: React.FC<NetworkGraphProps> = ({ characters, factions, onSelectCharacter }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [tooltip, setTooltip] = useState<{
    x: number;
    y: number;
    visible: boolean;
    content: {
        type: string;
        favor: number;
        desc: string;
        source: string;
        target: string;
    } | null;
  }>({
    x: 0,
    y: 0,
    visible: false,
    content: null
  });

  useEffect(() => {
    if (!svgRef.current || characters.length === 0) return;

    const width = svgRef.current.clientWidth;
    const height = 600;

    // Filter to only include characters with relationships to other alive characters
    const aliveIds = new Set(characters.map(c => c.id));
    const nodes: Node[] = characters.map(c => ({
      id: c.id,
      name: c.name,
      realmIdx: 1, // Simplified for now
      factionId: c.factionId,
      type: 'character'
    }));

    const links: Link[] = [];
    characters.forEach(c => {
      c.relationships.forEach(r => {
        if (aliveIds.has(r.targetId)) {
          // Avoid duplicates if mutual (simplified: only add if source < target id)
          if (c.id < r.targetId) {
             links.push({
               source: c.id,
               target: r.targetId,
               type: r.type,
               favor: r.favor
             });
          }
        }
      });
    });

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const g = svg.append("g");

    // Add zoom
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on("zoom", (event) => {
        g.attr("transform", event.transform);
      });

    svg.call(zoom);

    const simulation = d3.forceSimulation<Node>(nodes)
      .force("link", d3.forceLink<Node, Link>(links).id(d => d.id).distance(100))
      .force("charge", d3.forceManyBody().strength(-200))
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force("collision", d3.forceCollide().radius(30));

    const link = g.append("g")
      .selectAll("line")
      .data(links)
      .join("line")
      .attr("stroke", d => {
        if (d.type === 'Nemesis' || d.type === 'Rival') return '#ef4444';
        if (d.type === 'Master' || d.type === 'Disciple') return '#8b5cf6';
        if (d.type === 'Friend') return '#10b981';
        return '#94a3b8'; // Acquaintance
      })
      .attr("stroke-opacity", 0.6)
      .attr("stroke-width", d => Math.max(2, Math.abs(d.favor) / 15)) // Slightly thicker links for easier hover
      .attr("stroke-dasharray", d => (d.type === 'Master' || d.type === 'Disciple') ? "4 2" : null)
      .attr("class", "link transition-all cursor-crosshair")
      .on("mouseenter", (event, d) => {
        const sourceNode = d.source as Node;
        const targetNode = d.target as Node;
        setTooltip({
            x: event.clientX,
            y: event.clientY,
            visible: true,
            content: {
                type: d.type,
                favor: d.favor,
                desc: getRelationDescription(d.type, d.favor),
                source: sourceNode.name,
                target: targetNode.name
            }
        });
      })
      .on("mousemove", (event) => {
        setTooltip(prev => ({ ...prev, x: event.clientX, y: event.clientY }));
      })
      .on("mouseleave", () => {
        setTooltip(prev => ({ ...prev, visible: false }));
      });

    const node = g.append("g")
      .selectAll("g")
      .data(nodes)
      .join("g")
      .attr("cursor", "pointer")
      .on("click", (event, d) => {
        const char = characters.find(c => c.id === d.id);
        if (char) onSelectCharacter(char);
      })
      .call(d3.drag<SVGGElement, Node>()
        .on("start", dragstarted)
        .on("drag", dragged)
        .on("end", dragended) as any);

    node.append("circle")
      .attr("r", 8)
      .attr("fill", d => {
        const faction = factions.find(f => f.id === d.factionId);
        if (!faction) return "#94a3b8"; // Rogue
        return "#f59e0b"; // Faction member (simplified color)
      })
      .attr("stroke", "#ffffff")
      .attr("stroke-width", 1.5);

    node.append("text")
      .text(d => d.name)
      .attr("x", 12)
      .attr("y", 4)
      .attr("fill", "#cbd5e1")
      .style("font-size", "10px")
      .style("font-family", "monospace")
      .style("pointer-events", "none");

    simulation.on("tick", () => {
      link
        .attr("x1", (d: any) => d.source.x)
        .attr("y1", (d: any) => d.source.y)
        .attr("x2", (d: any) => d.target.x)
        .attr("y2", (d: any) => d.target.y);

      node
        .attr("transform", (d: any) => `translate(${d.x},${d.y})`);
    });

    function dragstarted(event: any) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      event.subject.fx = event.subject.x;
      event.subject.fy = event.subject.y;
    }

    function dragged(event: any) {
      event.subject.fx = event.x;
      event.subject.fy = event.y;
    }

    function dragended(event: any) {
      if (!event.active) simulation.alphaTarget(0);
      event.subject.fx = null;
      event.subject.fy = null;
    }

    return () => simulation.stop();
  }, [characters, factions]);

  return (
    <div className="w-full h-full min-h-[600px] bg-black/40 rounded-3xl border border-white/5 overflow-hidden relative">
      <div className="absolute top-4 left-4 z-10 space-y-1">
        <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-2">Legend</h3>
        <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
            <span className="text-[8px] text-slate-400 uppercase font-black">Friends</span>
        </div>
        <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-slate-400"></div>
            <span className="text-[8px] text-slate-400 uppercase font-black">Acquaintances</span>
        </div>
        <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-red-500"></div>
            <span className="text-[8px] text-slate-400 uppercase font-black">Rivals / Nemesis</span>
        </div>
        <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-violet-500"></div>
            <span className="text-[8px] text-slate-400 uppercase font-black">Master / Disciple</span>
        </div>
      </div>
      <svg ref={svgRef} className="w-full h-full" style={{ minHeight: '600px' }} />

      {/* Relationship Tooltip */}
      {tooltip.visible && tooltip.content && (
        <div 
          className="fixed pointer-events-none z-[100] bg-[#0b0e14]/95 backdrop-blur-md border border-white/10 rounded-xl p-3 shadow-2xl w-64 animate-in fade-in zoom-in duration-200"
          style={{ 
            left: tooltip.x + 15, 
            top: tooltip.y + 15
          }}
        >
          <div className="space-y-2">
            <div className="flex justify-between items-start">
              <span className={cn(
                "text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded",
                tooltip.content.type === 'Nemesis' || tooltip.content.type === 'Rival' ? "bg-red-500/20 text-red-400" :
                tooltip.content.type === 'Master' || tooltip.content.type === 'Disciple' ? "bg-violet-500/20 text-violet-400" :
                tooltip.content.type === 'Friend' ? "bg-emerald-500/20 text-emerald-400" :
                "bg-slate-500/20 text-slate-400"
              )}>
                {tooltip.content.type}
              </span>
              <div className="flex items-center gap-1">
                <span className="text-[9px] text-slate-500 font-bold uppercase">Favor</span>
                <span className={cn(
                    "text-[10px] font-mono font-bold",
                    tooltip.content.favor > 0 ? "text-emerald-400" : tooltip.content.favor < 0 ? "text-red-400" : "text-slate-400"
                )}>
                    {tooltip.content.favor > 0 ? '+' : ''}{tooltip.content.favor}
                </span>
              </div>
            </div>
            
            <div className="py-1">
                <p className="text-[10px] text-white/90 font-black uppercase leading-tight italic">
                    {tooltip.content.source} & <br/> {tooltip.content.target}
                </p>
            </div>

            <p className="text-[10px] text-slate-400 leading-relaxed">
              {tooltip.content.desc}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

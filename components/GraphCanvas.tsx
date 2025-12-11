import React, { useEffect, useRef, useState } from 'react';
import { 
    select, 
    zoom as d3Zoom, 
    forceSimulation, 
    forceLink, 
    forceManyBody, 
    forceCenter, 
    forceCollide, 
    drag, 
    stratify, 
    tree as d3Tree, 
    linkHorizontal,
    Simulation
} from 'd3';
import { GraphData, GraphNode, GraphLink, GraphTheme, LayoutType } from '../types';
import { DARK_THEME } from '../constants';

interface GraphCanvasProps {
  data: GraphData;
  width: number;
  height: number;
  theme?: GraphTheme;
  layout?: LayoutType;
  searchQuery?: string;
  highlightedPath?: string[] | null;
  onNodeClick: (node: GraphNode) => void;
  onNodeRightClick: (node: GraphNode, x: number, y: number) => void;
  onBackgroundClick: () => void;
  onNodeHover?: (node: GraphNode | null) => void;
  onLinkCreate?: (sourceId: string, targetId: string) => void;
}

const GraphCanvas: React.FC<GraphCanvasProps> = ({ 
  data, 
  width, 
  height, 
  theme = DARK_THEME,
  layout = 'force',
  searchQuery = '',
  highlightedPath = null,
  onNodeClick, 
  onNodeRightClick,
  onBackgroundClick,
  onNodeHover,
  onLinkCreate
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const simulationRef = useRef<Simulation<GraphNode, GraphLink> | null>(null);

  // Linking State
  const [isLinking, setIsLinking] = useState(false);
  const [tempLinkSource, setTempLinkSource] = useState<{ x: number, y: number } | null>(null);
  const [tempLinkTarget, setTempLinkTarget] = useState<{ x: number, y: number } | null>(null);

  // Helper to check if a node matches search
  const isMatch = (node: GraphNode | string | undefined, query: string) => {
    if (!query) return true;
    if (!node) return false;
    const q = query.toLowerCase();
    if (typeof node === 'string') return node.toLowerCase().includes(q);
    const idMatch = node.id?.toLowerCase().includes(q);
    const groupMatch = node.group?.toLowerCase().includes(q);
    const dataMatch = node.data && JSON.stringify(node.data).toLowerCase().includes(q);
    return idMatch || groupMatch || dataMatch;
  };

  // Helper to check if node/link is part of the highlighted path
  const isInPath = (id: string) => {
      if (!highlightedPath) return false;
      return highlightedPath.includes(id);
  };

  const isLinkInPath = (d: GraphLink) => {
      if (!d) return false;
      if (!highlightedPath || highlightedPath.length < 2) return false;
      const sId = typeof d.source === 'object' ? d.source.id : d.source as string;
      const tId = typeof d.target === 'object' ? d.target.id : d.target as string;
      
      const sIndex = highlightedPath.indexOf(sId);
      const tIndex = highlightedPath.indexOf(tId);
      
      if (sIndex === -1 || tIndex === -1) return false;
      return Math.abs(sIndex - tIndex) === 1;
  };

  // PROVENANCE LOGIC
  const getNodeColor = (d: GraphNode) => {
      if (!d) return theme.nodeColor(d);
      if (d.metadata?.creator === 'ai') return theme.aiNodeColor;
      if (d.metadata?.creator === 'human') return theme.humanNodeColor;
      return theme.nodeColor(d);
  };

  useEffect(() => {
    if (!svgRef.current) return;

    const svg = select(svgRef.current);
    svg.selectAll("*").remove(); 

    // Background
    svg.append("rect")
      .attr("width", "100%")
      .attr("height", "100%")
      .attr("fill", theme.backgroundColor);

    // Markers
    const defs = svg.append("defs");
    
    // Increased Marker Size for better visibility
    const MARKER_SIZE = 6; // increased from 4
    const REFX = 24; // adjusted for larger node radius + marker

    // Standard Arrow
    defs.append("marker")
      .attr("id", "arrowhead")
      .attr("viewBox", "0 -5 10 10")
      .attr("refX", REFX)
      .attr("refY", 0)
      .attr("markerWidth", MARKER_SIZE)
      .attr("markerHeight", MARKER_SIZE)
      .attr("orient", "auto")
      .append("path")
      .attr("d", "M0,-5L10,0L0,5")
      .attr("fill", theme.linkColor)
      .attr("fill-opacity", 1); // Full opacity
      
    // AI Arrow (Blue)
    defs.append("marker")
      .attr("id", "arrowhead-ai")
      .attr("viewBox", "0 -5 10 10")
      .attr("refX", REFX)
      .attr("refY", 0)
      .attr("markerWidth", MARKER_SIZE)
      .attr("markerHeight", MARKER_SIZE)
      .attr("orient", "auto")
      .append("path")
      .attr("d", "M0,-5L10,0L0,5")
      .attr("fill", theme.aiNodeColor)
      .attr("fill-opacity", 1);

    // Human Arrow (Orange)
    defs.append("marker")
      .attr("id", "arrowhead-human")
      .attr("viewBox", "0 -5 10 10")
      .attr("refX", REFX)
      .attr("refY", 0)
      .attr("markerWidth", MARKER_SIZE)
      .attr("markerHeight", MARKER_SIZE)
      .attr("orient", "auto")
      .append("path")
      .attr("d", "M0,-5L10,0L0,5")
      .attr("fill", theme.humanNodeColor)
      .attr("fill-opacity", 1);
      
    // Highlight Arrow
    defs.append("marker")
      .attr("id", "arrowhead-highlight")
      .attr("viewBox", "0 -5 10 10")
      .attr("refX", REFX)
      .attr("refY", 0)
      .attr("markerWidth", MARKER_SIZE)
      .attr("markerHeight", MARKER_SIZE)
      .attr("orient", "auto")
      .append("path")
      .attr("d", "M0,-5L10,0L0,5")
      .attr("fill", "#a855f7") 
      .attr("fill-opacity", 1);

    const mainGroup = svg.append("g");
    
    // Zoom Behavior
    const zoom = d3Zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on("zoom", (event) => {
        mainGroup.attr("transform", event.transform);
      });
    
    // Only enable zoom if NOT linking
    if (!isLinking) {
        svg.call(zoom);
    } else {
        svg.on(".zoom", null);
    }

    // --- Layout Logic ---
    let nodes = (data.nodes || []).map(d => Object.create(d)) as GraphNode[];
    let links = (data.links || []).filter(l => l && l.source && l.target).map(d => Object.create(d)) as GraphLink[];

    const linkGroup = mainGroup.append("g").attr("class", "links");
    
    const linkPath = linkGroup
      .selectAll("path")
      .data(links)
      .join("path")
      .attr("fill", "none")
      .attr("stroke-width", 1.5) // Kept visible but not overwhelming
      .attr("stroke", d => {
          if (d?.metadata?.creator === 'ai') return theme.aiNodeColor;
          if (d?.metadata?.creator === 'human') return theme.humanNodeColor;
          return theme.linkColor;
      })
      .attr("stroke-dasharray", d => {
           if (d?.metadata?.creator === 'human') return "4,2"; 
           return d.type === 'dependency' ? "4,4" : "0";
      })
      .attr("stroke-opacity", d => d.metadata ? 0.9 : (d.type === 'dependency' ? 0.6 : 0.8)) // Increased opacity
      .attr("marker-end", d => {
          if (d?.metadata?.creator === 'ai') return "url(#arrowhead-ai)";
          if (d?.metadata?.creator === 'human') return "url(#arrowhead-human)";
          return d.type === 'dependency' ? "url(#arrowhead)" : "url(#arrowhead)"; 
      });

    // Semantic Edge Labels (Predicates)
    const linkLabel = linkGroup
        .selectAll("text")
        .data(links.filter(l => l.label)) 
        .join("text")
        .text(d => d.label || "")
        .attr("font-size", "9px")
        .attr("font-weight", "bold")
        .attr("font-family", theme.fontFamily)
        .attr("fill", theme.textColor)
        .attr("text-anchor", "middle")
        .style("opacity", 0.9)
        .style("pointer-events", "none")
        .style("text-shadow", `0 1px 2px ${theme.backgroundColor}`);

    // Temp Link Drawing (Visual Feedback)
    if (isLinking && tempLinkSource && tempLinkTarget) {
        mainGroup.append("line")
            .attr("x1", tempLinkSource.x)
            .attr("y1", tempLinkSource.y)
            .attr("x2", tempLinkTarget.x)
            .attr("y2", tempLinkTarget.y)
            .attr("stroke", theme.humanNodeColor)
            .attr("stroke-width", 2)
            .attr("stroke-dasharray", "4,4")
            .attr("marker-end", "url(#arrowhead-human)")
            .attr("pointer-events", "none");
    }

    const nodeSelection = mainGroup.append("g")
      .attr("stroke", theme.nodeStrokeColor)
      .attr("stroke-width", 1.5)
      .selectAll<SVGCircleElement, GraphNode>("circle")
      .data(nodes)
      .join("circle")
      .attr("r", d => (d.val || 5) + 5)
      .attr("fill", d => getNodeColor(d))
      .attr("cursor", "pointer");

    const labelSelection = mainGroup.append("g")
      .selectAll("text")
      .data(nodes)
      .join("text")
      .text(d => d.id)
      .attr("font-size", "10px")
      .attr("font-family", theme.fontFamily)
      .attr("fill", theme.textColor)
      .attr("dx", 14)
      .attr("dy", 4)
      .style("pointer-events", "none")
      .style("user-select", "none")
      .style("text-shadow", `0 1px 2px ${theme.backgroundColor}`);

    // --- Layout Engines ---

    if ((layout === 'tree' || layout === 'radial') && nodes.length > 0) {
        try {
            const hierarchyLinks = links.filter(l => l.type !== 'dependency' && l.type !== 'identity');
            const parentMap = new Map<string, string>();
            hierarchyLinks.forEach(l => {
                const s = typeof l.source === 'object' ? (l.source as any).id : l.source;
                const t = typeof l.target === 'object' ? (l.target as any).id : l.target;
                if (s && t) parentMap.set(t, s);
            });

            const roots = nodes.filter(n => !parentMap.has(n.id));
            if (roots.length === 0 && nodes.length > 0) throw new Error("No roots found");

            let stratifyRoot: GraphNode;
            let stratifiedNodes = [...nodes];

            if (roots.length > 1) {
                const virtualRoot = { id: "__VIRTUAL_ROOT__" } as GraphNode;
                stratifiedNodes.push(virtualRoot);
                roots.forEach(r => parentMap.set(r.id, virtualRoot.id));
                stratifyRoot = virtualRoot;
            } else {
                stratifyRoot = roots[0];
            }

            const root = stratify<GraphNode>()
                .id(d => d.id)
                .parentId(d => parentMap.get(d.id))
                (stratifiedNodes);

            if (layout === 'radial') {
                const treeLayout = d3Tree<GraphNode>().size([2 * Math.PI, Math.min(width, height) / 2 - 100]);
                treeLayout(root);
                const radialPoint = (x: number, y: number) => [(y = +y) * Math.cos(x -= Math.PI / 2), y * Math.sin(x)];

                nodes.forEach((n: any) => {
                    const hierNode = root.descendants().find(h => h.id === n.id);
                    if (hierNode) {
                        const [rx, ry] = radialPoint(hierNode.x, hierNode.y);
                        n.x = rx + width/2;
                        n.y = ry + height/2;
                    }
                });
            } else {
                 const treeLayout = d3Tree<GraphNode>().size([height - 100, width - 200]);
                 treeLayout(root);
                 nodes.forEach((n: any) => {
                    const hierNode = root.descendants().find(h => h.id === n.id);
                    if (hierNode) {
                        n.x = hierNode.y + 50;
                        n.y = hierNode.x + 50;
                    }
                 });
            }

             nodeSelection
                .attr("cx", d => d.x!)
                .attr("cy", d => d.y!)
                .style("opacity", d => d.id === "__VIRTUAL_ROOT__" ? 0 : 1);

            labelSelection
                .attr("x", d => d.x!)
                .attr("y", d => d.y!)
                .style("opacity", d => d.id === "__VIRTUAL_ROOT__" ? 0 : 1);

            linkPath.attr("d", (d: any) => {
                     if (d.type === 'identity') return null;
                     const sourceNode = nodes.find(n => n.id === (typeof d.source === 'object' ? d.source.id : d.source));
                     const targetNode = nodes.find(n => n.id === (typeof d.target === 'object' ? d.target.id : d.target));
                     if (!sourceNode || !targetNode || sourceNode.id === "__VIRTUAL_ROOT__") return null;

                     if (layout === 'radial') return `M${sourceNode.x},${sourceNode.y} L${targetNode.x},${targetNode.y}`;
                     if (d.type !== 'dependency') {
                         const generator = linkHorizontal<any, GraphNode>()
                            .x((d) => d.x || 0)
                            .y((d) => d.y || 0);
                         return generator({ source: sourceNode, target: targetNode });
                     }
                     const dx = targetNode.x! - sourceNode.x!;
                     const dy = targetNode.y! - sourceNode.y!;
                     const dr = Math.sqrt(dx * dx + dy * dy);
                     return `M${sourceNode.x},${sourceNode.y}A${dr},${dr} 0 0,1 ${targetNode.x},${targetNode.y}`;
                });
            
            linkLabel
                .attr("x", (d: any) => {
                    const s = nodes.find(n => n.id === (d.source.id || d.source));
                    const t = nodes.find(n => n.id === (d.target.id || d.target));
                    return s && t ? (s.x! + t.x!) / 2 : 0;
                })
                .attr("y", (d: any) => {
                    const s = nodes.find(n => n.id === (d.source.id || d.source));
                    const t = nodes.find(n => n.id === (d.target.id || d.target));
                    return s && t ? (s.y! + t.y!) / 2 - 5 : 0;
                });

        } catch (e) {
            console.warn("Tree layout failed", e);
            runForceSimulation();
        }

    } else {
        runForceSimulation();
    }

    function runForceSimulation() {
        const simulation = forceSimulation<GraphNode>(nodes)
            .force("link", forceLink<GraphNode, GraphLink>(links)
                .id(d => d.id)
                .distance(d => {
                    if (d.type === 'identity') return 5; 
                    if (d.value) return Math.max(50, d.value * 4); // Increased multiplier for clarity 
                    return 120; // Increased default
                })
            )
            .force("charge", forceManyBody().strength(-400))
            .force("center", forceCenter(width / 2, height / 2))
            .force("collide", forceCollide(35));

        simulationRef.current = simulation;

        nodeSelection.call(drag<SVGCircleElement, GraphNode>()
            .on("start", (event, d) => {
                if (event.sourceEvent.shiftKey) {
                    setIsLinking(true);
                    setTempLinkSource({ x: d.x!, y: d.y! });
                    setTempLinkTarget({ x: d.x!, y: d.y! });
                    // Do NOT restart simulation for linking
                } else {
                    if (!event.active) simulation.alphaTarget(0.3).restart();
                    d.fx = d.x;
                    d.fy = d.y;
                }
            })
            .on("drag", (event, d) => {
                if (isLinking) {
                    setTempLinkTarget({ x: event.x, y: event.y });
                } else {
                    d.fx = event.x;
                    d.fy = event.y;
                }
            })
            .on("end", (event, d) => {
                if (isLinking) {
                     // Hit Test
                     if (onLinkCreate && simulationRef.current) {
                         // Find the node nearest to the mouse drop
                         const dropNode = simulationRef.current.find(event.x, event.y, 30); // 30px radius
                         if (dropNode && dropNode.id !== d.id) {
                             onLinkCreate(d.id, dropNode.id);
                         }
                     }

                     setIsLinking(false);
                     setTempLinkSource(null);
                     setTempLinkTarget(null);
                } else {
                    if (!event.active) simulation.alphaTarget(0);
                    d.fx = null;
                    d.fy = null;
                }
            })
        );

        simulation.on("tick", () => {
            linkPath.attr("d", d => {
                 const sourceNode = d.source as GraphNode;
                 const targetNode = d.target as GraphNode;
                 if (!sourceNode.x || !targetNode.x) return "";
                 const sx = sourceNode.x!, sy = sourceNode.y!, tx = targetNode.x!, ty = targetNode.y!;
                 // Make arc slightly more pronounced if it's a dependency
                 if (d.type === 'dependency' || d.label) { 
                     const dx = tx - sx, dy = ty - sy;
                     const dr = Math.sqrt(dx * dx + dy * dy) * 1.5;
                     return `M${sx},${sy}A${dr},${dr} 0 0,1 ${tx},${ty}`;
                 }
                 return `M${sx},${sy}L${tx},${ty}`;
            });

            linkLabel
                .attr("x", (d: any) => (d.source.x + d.target.x) / 2)
                .attr("y", (d: any) => (d.source.y + d.target.y) / 2 - 5);

            nodeSelection.attr("cx", d => d.x!).attr("cy", d => d.y!);
            labelSelection.attr("x", d => d.x!).attr("y", d => d.y!);
        });
    }

    // --- Interaction Listeners ---
    nodeSelection.on("dblclick", (event, d) => {
      event.stopPropagation();
      onNodeClick(d);
    });

    nodeSelection.on("contextmenu", (event, d) => {
      event.preventDefault();
      onNodeRightClick(d, event.pageX, event.pageY);
    });
    
    // Hover
    nodeSelection
        .on("mouseenter", (event, d) => {
            if (d.canonicalName) {
                const identical = nodes.filter(n => n.canonicalName === d.canonicalName && n.id !== d.id);
                select(event.currentTarget).attr("stroke", "#fff").attr("stroke-width", 3);
                if (identical.length > 0) {
                     nodeSelection.filter(n => n.canonicalName === d.canonicalName)
                        .attr("stroke", "#fff").attr("stroke-width", 3)
                        .attr("r", (n: any) => (n.val || 5) + 8);
                }
            }
            if (onNodeHover) onNodeHover(d);
        })
        .on("mouseleave", (event, d) => {
            nodeSelection
                .attr("stroke", theme.nodeStrokeColor).attr("stroke-width", 1.5)
                .attr("r", (d: any) => (d.val || 5) + 5);
            if (onNodeHover) onNodeHover(null);
        });

    svg.on("click", (event) => {
        if (event.target === svgRef.current || (event.target as Element).tagName === 'rect') {
            onBackgroundClick();
        }
    });

    return () => {
        if(simulationRef.current) simulationRef.current.stop();
    };
  }, [data, width, height, theme, layout, isLinking]);

  // Effects (Highlighting)
  useEffect(() => {
    if (!svgRef.current) return;
    const svg = select(svgRef.current);
    const DIMMED = 0.1;
    const FULL = 1;
    const isPathActive = highlightedPath && highlightedPath.length > 0;

    svg.selectAll("circle").transition().duration(300)
       .style("opacity", (d: any) => {
           if (!d) return DIMMED;
           if (isPathActive) return isInPath(d.id) ? FULL : DIMMED;
           return isMatch(d, searchQuery) ? FULL : DIMMED;
       })
       .attr("fill", (d: any) => {
           if (d && isPathActive && isInPath(d.id)) return "#a855f7";
           return getNodeColor(d);
       });

    svg.selectAll("text").transition().duration(300)
       .style("opacity", (d: any) => {
           if (!d) return DIMMED;
           if ((d as any).source) return FULL; 
           if (isPathActive) return isInPath(d.id) ? FULL : DIMMED;
           return isMatch(d, searchQuery) ? FULL : DIMMED;
       });

    svg.selectAll("path").transition().duration(300)
       .style("opacity", (d: any) => {
           // Ensure markers don't get hidden by logic intended for links
           if (!d) return 1; 
           
           if (isPathActive) return isLinkInPath(d) ? 1 : DIMMED;
           const sMatch = isMatch(d.source, searchQuery);
           const tMatch = isMatch(d.target, searchQuery);
           
           if (d.metadata) return (sMatch && tMatch) ? 0.9 : DIMMED;
           return (sMatch && tMatch) ? (d.type === 'dependency' ? 0.6 : 0.8) : DIMMED;
       })
       .attr("stroke", (d: any) => {
           if (!d) return null; 
           if (isLinkInPath(d)) return "#a855f7";
           if (d?.metadata?.creator === 'ai') return theme.aiNodeColor;
           if (d?.metadata?.creator === 'human') return theme.humanNodeColor;
           return theme.linkColor;
       })
       .attr("marker-end", (d: any) => {
          if (!d) return null;
          if (isLinkInPath(d)) return "url(#arrowhead-highlight)";
          if (d?.metadata?.creator === 'ai') return "url(#arrowhead-ai)";
          if (d?.metadata?.creator === 'human') return "url(#arrowhead-human)";
          return d?.type === 'dependency' ? "url(#arrowhead)" : "url(#arrowhead)";
       });

  }, [searchQuery, highlightedPath, data]);

  return (
    <div className="w-full h-full overflow-hidden relative shadow-inner" style={{ backgroundColor: theme.backgroundColor }}>
      <svg ref={svgRef} width={width} height={height} className={isLinking ? "cursor-crosshair" : "cursor-move"} id="graph-export-target" />
      <div className="absolute bottom-4 left-4 text-xs pointer-events-none opacity-60 flex flex-col gap-1" style={{ color: theme.textColor }}>
         <div><span className="inline-block w-8 h-px align-middle bg-current opacity-70 mr-2"></span> Hierarchy</div>
         <div><span className="inline-block w-8 h-px align-middle bg-current opacity-60 border-b border-dashed mr-2" style={{ borderBottomStyle: 'dashed' }}></span> Dependency</div>
         <div><strong className="opacity-100">Shift + Drag</strong> to Link Nodes</div>
         {/* Provenance Legend */}
         {data.nodes.some(n => n.metadata) && (
             <>
                <div className="mt-2 text-[10px] font-bold uppercase tracking-wider opacity-80">Provenance</div>
                <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: theme.aiNodeColor }}></span> AI Generated
                </div>
                <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: theme.humanNodeColor }}></span> Human Annotation
                </div>
             </>
         )}
      </div>
    </div>
  );
};

export default GraphCanvas;
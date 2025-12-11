import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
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
  onNodeHover
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const simulationRef = useRef<d3.Simulation<GraphNode, GraphLink> | null>(null);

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
      
      // Check if both nodes are in path AND they are adjacent in the path sequence
      const sIndex = highlightedPath.indexOf(sId);
      const tIndex = highlightedPath.indexOf(tId);
      
      if (sIndex === -1 || tIndex === -1) return false;
      return Math.abs(sIndex - tIndex) === 1;
  };

  useEffect(() => {
    if (!svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove(); // Clear previous render

    // 1. Background
    svg.append("rect")
      .attr("width", "100%")
      .attr("height", "100%")
      .attr("fill", theme.backgroundColor);

    // 2. Markers (Arrows) - UPDATED: Made smaller and cleaner
    const defs = svg.append("defs");
    
    // Standard Arrow
    defs.append("marker")
      .attr("id", "arrowhead")
      .attr("viewBox", "0 -5 10 10")
      .attr("refX", 22) // Pushed back to not overlap node edge (Assuming radius ~12)
      .attr("refY", 0)
      .attr("markerWidth", 4) // Smaller width
      .attr("markerHeight", 4) // Smaller height
      .attr("orient", "auto")
      .append("path")
      .attr("d", "M0,-5L10,0L0,5")
      .attr("fill", theme.linkColor)
      .attr("fill-opacity", 0.8);
      
    // Highlight Arrow
    defs.append("marker")
      .attr("id", "arrowhead-highlight")
      .attr("viewBox", "0 -5 10 10")
      .attr("refX", 22)
      .attr("refY", 0)
      .attr("markerWidth", 5)
      .attr("markerHeight", 5)
      .attr("orient", "auto")
      .append("path")
      .attr("d", "M0,-5L10,0L0,5")
      .attr("fill", "#a855f7") // Purple-500
      .attr("fill-opacity", 1);
      
    // Dependency Arrow (Dashed style usually)
    defs.append("marker")
      .attr("id", "arrowhead-dep")
      .attr("viewBox", "0 -5 10 10")
      .attr("refX", 22)
      .attr("refY", 0)
      .attr("markerWidth", 4)
      .attr("markerHeight", 4)
      .attr("orient", "auto")
      .append("path")
      .attr("d", "M0,-5L10,0L0,5")
      .attr("fill", theme.linkColor) 
      .attr("fill-opacity", 0.5);

    const mainGroup = svg.append("g");

    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on("zoom", (event) => {
        mainGroup.attr("transform", event.transform);
      });
    svg.call(zoom);

    // --- Layout Logic ---
    let nodes = (data.nodes || []).map(d => Object.create(d)) as GraphNode[];
    let links = (data.links || []).filter(l => l && l.source && l.target).map(d => Object.create(d)) as GraphLink[];

    const linkSelection = mainGroup.append("g")
      .attr("stroke", theme.linkColor)
      .selectAll("path")
      .data(links)
      .join("path")
      .attr("fill", "none")
      // UPDATED: Constant stroke width (cleaner), unless highlighted later
      .attr("stroke-width", 1.5) 
      .attr("stroke-dasharray", d => d.type === 'dependency' ? "4,4" : "0")
      .attr("stroke-opacity", d => d.type === 'dependency' ? 0.4 : 0.6)
      .attr("marker-end", d => d.type === 'dependency' ? "url(#arrowhead-dep)" : "url(#arrowhead)");

    const nodeSelection = mainGroup.append("g")
      .attr("stroke", theme.nodeStrokeColor)
      .attr("stroke-width", 1.5)
      .selectAll<SVGCircleElement, GraphNode>("circle")
      .data(nodes)
      .join("circle")
      .attr("r", d => (d.val || 5) + 5) // Base radius ~10px
      .attr("fill", d => theme.nodeColor(d))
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

            const root = d3.stratify<GraphNode>()
                .id(d => d.id)
                .parentId(d => parentMap.get(d.id))
                (stratifiedNodes);

            if (layout === 'radial') {
                const treeLayout = d3.tree<GraphNode>().size([2 * Math.PI, Math.min(width, height) / 2 - 100]);
                treeLayout(root);
                
                const radialPoint = (x: number, y: number) => {
                    return [(y = +y) * Math.cos(x -= Math.PI / 2), y * Math.sin(x)];
                }

                nodes.forEach((n: any) => {
                    const hierNode = root.descendants().find(h => h.id === n.id);
                    if (hierNode) {
                        const [rx, ry] = radialPoint(hierNode.x, hierNode.y);
                        n.x = rx + width/2;
                        n.y = ry + height/2;
                    }
                });
            } else {
                 // Tree - Horizontal
                 const treeLayout = d3.tree<GraphNode>().size([height - 100, width - 200]); // Swap for horizontal
                 treeLayout(root);
                 
                 nodes.forEach((n: any) => {
                    const hierNode = root.descendants().find(h => h.id === n.id);
                    if (hierNode) {
                        n.x = hierNode.y + 50; // Swap x/y for horizontal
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

            linkSelection
                .attr("d", (d: any) => {
                     // Hide identity links in Tree
                     if (d.type === 'identity') return null;

                     const sourceNode = nodes.find(n => n.id === (typeof d.source === 'object' ? d.source.id : d.source));
                     const targetNode = nodes.find(n => n.id === (typeof d.target === 'object' ? d.target.id : d.target));
                     
                     if (!sourceNode || !targetNode || sourceNode.id === "__VIRTUAL_ROOT__") return null;

                     if (layout === 'radial') {
                         return `M${sourceNode.x},${sourceNode.y} L${targetNode.x},${targetNode.y}`;
                     }
                     
                     // Horizontal Bezier for Hierarchy
                     if (d.type !== 'dependency') {
                         const generator = d3.linkHorizontal()
                            .x((d: any) => d.x)
                            .y((d: any) => d.y);
                         return generator({ source: sourceNode, target: targetNode });
                     }
                     
                     // Dependencies Curve
                     const dx = targetNode.x! - sourceNode.x!;
                     const dy = targetNode.y! - sourceNode.y!;
                     const dr = Math.sqrt(dx * dx + dy * dy);
                     return `M${sourceNode.x},${sourceNode.y}A${dr},${dr} 0 0,1 ${targetNode.x},${targetNode.y}`;
                })
                .style("opacity", (d: any) => d.type === 'identity' ? 0 : null);

        } catch (e) {
            console.warn("Tree layout failed", e);
            runForceSimulation();
        }

    } else {
        runForceSimulation();
    }

    function runForceSimulation() {
        const simulation = d3.forceSimulation<GraphNode>(nodes)
            .force("link", d3.forceLink<GraphNode, GraphLink>(links)
                .id(d => d.id)
                .distance(d => {
                    // Weighted Force Logic - UPDATED
                    if (d.type === 'identity') return 5; // Clump identicals
                    
                    // If weight/value is provided (Distance in km), scale it more aggressively
                    // This creates the "Length" visualization you requested.
                    if (d.value) return Math.max(50, d.value * 3); 
                    
                    return 100; // Default length
                })
            )
            .force("charge", d3.forceManyBody().strength(-300))
            .force("center", d3.forceCenter(width / 2, height / 2))
            .force("collide", d3.forceCollide(30));

        simulationRef.current = simulation;

        nodeSelection.call(d3.drag<SVGCircleElement, GraphNode>()
            .on("start", (event, d) => {
                if (!event.active) simulation.alphaTarget(0.3).restart();
                d.fx = d.x;
                d.fy = d.y;
            })
            .on("drag", (event, d) => {
                d.fx = event.x;
                d.fy = event.y;
            })
            .on("end", (event, d) => {
                if (!event.active) simulation.alphaTarget(0);
                d.fx = null;
                d.fy = null;
            })
        );

        simulation.on("tick", () => {
            linkSelection.attr("d", d => {
                 const sourceNode = d.source as GraphNode;
                 const targetNode = d.target as GraphNode;
                 if (!sourceNode.x || !targetNode.x) return "";

                 const sx = sourceNode.x!, sy = sourceNode.y!, tx = targetNode.x!, ty = targetNode.y!;
                 
                 // UPDATED: Make dependencies straighter or slightly curved, not huge loops
                 if (d.type === 'dependency') {
                     const dx = tx - sx, dy = ty - sy;
                     const dr = Math.sqrt(dx * dx + dy * dy) * 1.5; // Flatter curve
                     return `M${sx},${sy}A${dr},${dr} 0 0,1 ${tx},${ty}`;
                 }
                 return `M${sx},${sy}L${tx},${ty}`;
            })
            .style("opacity", (d: any) => d.type === 'identity' ? (layout === 'force' ? 0.2 : 0) : null);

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
    
    // Hover for Cross-Highlighting
    nodeSelection
        .on("mouseenter", (event, d) => {
            if (d.canonicalName) {
                const identical = nodes.filter(n => n.canonicalName === d.canonicalName && n.id !== d.id);
                d3.select(event.currentTarget).attr("stroke", "#fff").attr("stroke-width", 3);
                if (identical.length > 0) {
                     nodeSelection.filter(n => n.canonicalName === d.canonicalName)
                        .attr("stroke", "#fff").attr("stroke-width", 3)
                        .attr("r", (n: any) => (n.val || 5) + 8);
                }
            }
            if (onNodeHover) onNodeHover(d);
        })
        .on("mouseleave", (event, d) => {
            // Reset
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
  }, [data, width, height, theme, layout]);

  // Effects for Search and Path Highlighting
  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    const DIMMED = 0.1;
    const FULL = 1;
    
    // Check if any path is active
    const isPathActive = highlightedPath && highlightedPath.length > 0;

    svg.selectAll("circle").transition().duration(300)
       .style("opacity", (d: any) => {
           if (!d) return DIMMED;
           if (isPathActive) return isInPath(d.id) ? FULL : DIMMED;
           return isMatch(d, searchQuery) ? FULL : DIMMED;
       })
       .attr("fill", (d: any) => {
           if (d && isPathActive && isInPath(d.id)) return "#a855f7"; // Highlight Color
           return theme.nodeColor(d);
       });

    svg.selectAll("text").transition().duration(300)
       .style("opacity", (d: any) => {
           if (!d) return DIMMED;
           if (isPathActive) return isInPath(d.id) ? FULL : DIMMED;
           return isMatch(d, searchQuery) ? FULL : DIMMED;
       });

    svg.selectAll("path").transition().duration(300)
       .style("opacity", (d: any) => {
           if (!d) return DIMMED;
           if (isPathActive) {
               return isLinkInPath(d) ? 1 : DIMMED;
           }
           const sMatch = isMatch(d.source, searchQuery);
           const tMatch = isMatch(d.target, searchQuery);
           return (sMatch && tMatch) ? (d.type === 'dependency' ? 0.4 : 0.6) : DIMMED;
       })
       .attr("stroke", (d: any) => (d && isLinkInPath(d)) ? "#a855f7" : theme.linkColor)
       .attr("stroke-width", (d: any) => {
           // Highlighted Path gets thicker, everything else stays elegant/thin
           if (d && isLinkInPath(d)) return 3;
           return 1.5; 
       })
       .attr("marker-end", (d: any) => (d && isLinkInPath(d)) ? "url(#arrowhead-highlight)" : (d?.type === 'dependency' ? "url(#arrowhead-dep)" : "url(#arrowhead)"));

  }, [searchQuery, highlightedPath, data]);

  return (
    <div className="w-full h-full overflow-hidden relative shadow-inner" style={{ backgroundColor: theme.backgroundColor }}>
      <svg ref={svgRef} width={width} height={height} className="cursor-move" id="graph-export-target" />
      <div className="absolute bottom-4 left-4 text-xs pointer-events-none opacity-60 flex flex-col gap-1" style={{ color: theme.textColor }}>
         <div><span className="inline-block w-8 h-px align-middle bg-current opacity-70 mr-2"></span> Hierarchy</div>
         <div><span className="inline-block w-8 h-px align-middle bg-current opacity-40 border-b border-dashed mr-2" style={{ borderBottomStyle: 'dashed' }}></span> Dependency</div>
      </div>
    </div>
  );
};

export default GraphCanvas;
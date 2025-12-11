import React, { useState, useEffect } from 'react';
import { Play, ArrowRight, TrendingUp, Zap, X, ArrowUpDown, Trash2, CheckSquare, Square, Info, AlertTriangle, Compass, Route, Lightbulb } from 'lucide-react';
import { GraphData, GraphTheme } from '../types';
import { bfsShortestPath, dijkstraShortestPath, findLongestPath, dfsPath, astarShortestPath, diagnosePathFailure } from '../services/algorithmService';

interface AnalysisPanelProps {
  data: GraphData;
  theme: GraphTheme;
  onClose: () => void;
  onPathFound: (path: string[]) => void;
  startNode: string;
  endNode: string;
  setStartNode: (id: string) => void;
  setEndNode: (id: string) => void;
}

const ALGO_INFO = {
    bfs: {
        title: "Breadth-First Search (BFS)",
        subtitle: "Fewest Hops",
        description: "Explores the graph layer by layer. Guarantees the shortest path in terms of the number of edges (hops), ignoring distance/weight.",
        bestFor: "Network hops, social degrees of separation.",
        rules: ["Unweighted.", "Guarantees shortest path (edges)."]
    },
    dfs: {
        title: "Depth-First Search (DFS)",
        subtitle: "Any Path (Exploration)",
        description: "Explores as deep as possible along each branch before backtracking. Does NOT guarantee the shortest path.",
        bestFor: "Maze solving, topological sorting, checking connectivity.",
        rules: ["Unweighted.", "No optimality guarantee."]
    },
    dijkstra: {
        title: "Dijkstra's Algorithm",
        subtitle: "Lowest Cost",
        description: "Finds the path with the lowest total 'weight' (sum of link values). Checks every promising path.",
        bestFor: "Logistics, weighted networks, maps.",
        rules: ["Weighted.", "Guarantees shortest path (cost)."]
    },
    astar: {
        title: "A* (A-Star) Search",
        subtitle: "Heuristic Path",
        description: "An informed search that uses a 'Heuristic' to guess the distance to the goal. In GraphMind, it uses the visual distance on screen.",
        bestFor: "Spatial maps, video games, visual navigation.",
        rules: ["Weighted + Heuristic.", "Faster than Dijkstra for maps."]
    },
    longest: {
        title: "Longest Simple Path",
        subtitle: "Max Duration",
        description: "Uses Backtracking DFS to find the longest route without repeating nodes. This allows it to work on cyclic graphs (unlike topological sort) but is computationally heavier.",
        bestFor: "Project management critical paths, analyzing maximum exposure.",
        rules: ["Computationally expensive.", "Directed only.", "Handles cycles safely."]
    }
};

const AnalysisPanel: React.FC<AnalysisPanelProps> = ({ 
    data, theme, onClose, onPathFound, startNode, endNode, setStartNode, setEndNode
}) => {
  const [result, setResult] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [diagnostic, setDiagnostic] = useState<string | null>(null);
  const [isUndirected, setIsUndirected] = useState(false);
  const [activeInfo, setActiveInfo] = useState<keyof typeof ALGO_INFO | null>(null);

  // Clear result if nodes change
  useEffect(() => {
    setResult(null);
    setError(null);
    setDiagnostic(null);
    onPathFound([]);
  }, [startNode, endNode]);

  const handleRun = (algo: 'bfs' | 'dfs' | 'dijkstra' | 'astar' | 'longest') => {
      if (!startNode || !endNode) {
          setError("Please select both start and end nodes.");
          return;
      }
      
      setError(null);
      setDiagnostic(null);
      let path: string[] = [];

      try {
          if (algo === 'bfs') {
              path = bfsShortestPath(data, startNode, endNode, !isUndirected); 
          } else if (algo === 'dfs') {
              path = dfsPath(data, startNode, endNode, !isUndirected);
          } else if (algo === 'dijkstra') {
              path = dijkstraShortestPath(data, startNode, endNode, !isUndirected);
          } else if (algo === 'astar') {
              path = astarShortestPath(data, startNode, endNode, !isUndirected);
          } else {
              if (isUndirected) {
                  setError("Longest Path requires Directed graph mode.");
                  return;
              }
              path = findLongestPath(data, startNode, endNode);
          }

          if (path.length === 0) {
              setError("No path found between selected nodes.");
              setResult(null);
              onPathFound([]);
              
              // Run Diagnostics
              const reason = diagnosePathFailure(data, startNode, endNode, !isUndirected);
              setDiagnostic(reason);
          } else {
              setResult(path);
              onPathFound(path);
          }
      } catch (e) {
          setError((e as Error).message);
          setResult(null);
      }
  };

  const handleSwap = () => {
      const temp = startNode;
      setStartNode(endNode);
      setEndNode(temp);
  };

  const handleClear = () => {
      setStartNode('');
      setEndNode('');
      setResult(null);
      setError(null);
      setDiagnostic(null);
      onPathFound([]);
      setActiveInfo(null);
  };

  const toggleInfo = (key: keyof typeof ALGO_INFO) => {
      setActiveInfo(prev => prev === key ? null : key);
  };

  const sortedNodes = [...data.nodes].sort((a, b) => a.id.localeCompare(b.id));

  return (
    <div 
        className="absolute top-20 right-4 w-96 rounded-lg shadow-xl border overflow-hidden flex flex-col animate-in slide-in-from-right-10 z-20 max-h-[85vh] flex"
        style={{ backgroundColor: theme.backgroundColor, borderColor: theme.linkColor, color: theme.textColor }}
    >
      <div className="p-3 border-b flex justify-between items-center bg-slate-500/10 shrink-0" style={{ borderColor: theme.linkColor }}>
        <h3 className="font-semibold text-sm flex items-center gap-2">
            <Zap size={16} className="text-yellow-400" />
            Graph Analysis Tools
        </h3>
        <button onClick={onClose} className="hover:text-red-400"><X size={16} /></button>
      </div>

      <div className="p-4 space-y-4 overflow-y-auto custom-scrollbar">
          {/* Node Selection */}
          <div className="flex flex-col gap-4 relative bg-slate-500/5 p-3 rounded-lg border border-slate-500/10">
              <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase opacity-70 tracking-wider">Start Node</label>
                  <select 
                    value={startNode} 
                    onChange={e => setStartNode(e.target.value)}
                    className="w-full p-2 rounded bg-slate-900/50 border border-slate-700 text-sm outline-none focus:ring-1 focus:ring-blue-500"
                    style={{ color: theme.textColor }}
                  >
                      <option value="">Select Node...</option>
                      {sortedNodes.map(n => <option key={n.id} value={n.id}>{n.id}</option>)}
                  </select>
              </div>

              <button 
                onClick={handleSwap}
                className="absolute top-[3rem] right-[0.5rem] p-1.5 rounded-full bg-slate-700 hover:bg-blue-600 transition shadow-md z-10 border border-slate-600"
                title="Swap Start/End"
              >
                  <ArrowUpDown size={14} className="text-white" />
              </button>

              <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase opacity-70 tracking-wider">End Node</label>
                  <select 
                    value={endNode} 
                    onChange={e => setEndNode(e.target.value)}
                    className="w-full p-2 rounded bg-slate-900/50 border border-slate-700 text-sm outline-none focus:ring-1 focus:ring-blue-500"
                    style={{ color: theme.textColor }}
                  >
                       <option value="">Select Node...</option>
                      {sortedNodes.map(n => <option key={n.id} value={n.id}>{n.id}</option>)}
                  </select>
              </div>
          </div>
          
          <button 
            onClick={() => setIsUndirected(!isUndirected)}
            className="flex items-center gap-2 text-xs opacity-80 hover:opacity-100 transition py-1"
          >
             {isUndirected ? <CheckSquare size={14} className="text-blue-400" /> : <Square size={14} />}
             Treat as Undirected (Bi-directional)
          </button>

          {/* Tools Section */}
          <div className="space-y-3 pt-2">
              
              {/* BFS */}
              <div className="flex gap-2">
                  <button onClick={() => handleRun('bfs')} className="flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition shadow-sm">
                      <ArrowRight size={14} /> {ALGO_INFO.bfs.subtitle}
                  </button>
                  <button onClick={() => toggleInfo('bfs')} className={`px-2 rounded border transition ${activeInfo === 'bfs' ? 'bg-blue-500/20 border-blue-500 text-blue-400' : 'border-slate-700 hover:bg-slate-700 text-slate-400'}`}><Info size={14} /></button>
              </div>
              {activeInfo === 'bfs' && (
                  <div className="text-xs bg-blue-500/10 border border-blue-500/20 rounded-md p-3">
                      <h4 className="font-bold text-blue-400 mb-1">{ALGO_INFO.bfs.title}</h4>
                      <p className="opacity-90">{ALGO_INFO.bfs.description}</p>
                  </div>
              )}

               {/* DFS */}
               <div className="flex gap-2">
                  <button onClick={() => handleRun('dfs')} className="flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded bg-slate-600 hover:bg-slate-700 text-white text-xs font-medium transition shadow-sm">
                      <Route size={14} /> {ALGO_INFO.dfs.subtitle}
                  </button>
                  <button onClick={() => toggleInfo('dfs')} className={`px-2 rounded border transition ${activeInfo === 'dfs' ? 'bg-slate-500/20 border-slate-500 text-slate-400' : 'border-slate-700 hover:bg-slate-700 text-slate-400'}`}><Info size={14} /></button>
              </div>
              {activeInfo === 'dfs' && (
                  <div className="text-xs bg-slate-500/10 border border-slate-500/20 rounded-md p-3">
                      <h4 className="font-bold text-slate-400 mb-1">{ALGO_INFO.dfs.title}</h4>
                      <p className="opacity-90">{ALGO_INFO.dfs.description}</p>
                  </div>
              )}

              {/* Dijkstra */}
              <div className="flex gap-2">
                  <button onClick={() => handleRun('dijkstra')} className="flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium transition shadow-sm">
                      <TrendingUp size={14} /> {ALGO_INFO.dijkstra.subtitle}
                  </button>
                  <button onClick={() => toggleInfo('dijkstra')} className={`px-2 rounded border transition ${activeInfo === 'dijkstra' ? 'bg-indigo-500/20 border-indigo-500 text-indigo-400' : 'border-slate-700 hover:bg-slate-700 text-slate-400'}`}><Info size={14} /></button>
              </div>
              {activeInfo === 'dijkstra' && (
                  <div className="text-xs bg-indigo-500/10 border border-indigo-500/20 rounded-md p-3">
                      <h4 className="font-bold text-indigo-400 mb-1">{ALGO_INFO.dijkstra.title}</h4>
                      <p className="opacity-90">{ALGO_INFO.dijkstra.description}</p>
                  </div>
              )}

               {/* A* */}
               <div className="flex gap-2">
                  <button onClick={() => handleRun('astar')} className="flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded bg-purple-600 hover:bg-purple-700 text-white text-xs font-medium transition shadow-sm">
                      <Compass size={14} /> {ALGO_INFO.astar.subtitle}
                  </button>
                  <button onClick={() => toggleInfo('astar')} className={`px-2 rounded border transition ${activeInfo === 'astar' ? 'bg-purple-500/20 border-purple-500 text-purple-400' : 'border-slate-700 hover:bg-slate-700 text-slate-400'}`}><Info size={14} /></button>
              </div>
              {activeInfo === 'astar' && (
                  <div className="text-xs bg-purple-500/10 border border-purple-500/20 rounded-md p-3">
                      <h4 className="font-bold text-purple-400 mb-1">{ALGO_INFO.astar.title}</h4>
                      <p className="opacity-90">{ALGO_INFO.astar.description}</p>
                      <div className="mt-1 text-[10px] opacity-70">Heuristic: Visual Euclidean Distance</div>
                  </div>
              )}

              {/* Longest Path */}
              <div className="flex gap-2">
                  <button onClick={() => handleRun('longest')} className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded text-white text-xs font-medium transition shadow-sm ${isUndirected ? 'bg-slate-700 cursor-not-allowed opacity-50' : 'bg-emerald-600 hover:bg-emerald-700'}`} disabled={isUndirected}>
                      <Play size={14} /> {ALGO_INFO.longest.subtitle}
                  </button>
                  <button onClick={() => toggleInfo('longest')} className={`px-2 rounded border transition ${activeInfo === 'longest' ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' : 'border-slate-700 hover:bg-slate-700 text-slate-400'}`}><Info size={14} /></button>
              </div>
              {activeInfo === 'longest' && (
                  <div className="text-xs bg-emerald-500/10 border border-emerald-500/20 rounded-md p-3">
                      <h4 className="font-bold text-emerald-400 mb-1">{ALGO_INFO.longest.title}</h4>
                      <p className="opacity-90">{ALGO_INFO.longest.description}</p>
                  </div>
              )}
          </div>

          {(error || result) && (
              <div className="flex justify-end pt-2 border-t border-slate-700/50">
                   <button onClick={handleClear} className="text-xs text-slate-400 hover:text-red-400 flex items-center gap-1 transition">
                       <Trash2 size={12} /> Clear Results
                   </button>
              </div>
          )}

          {error && (
              <div className="space-y-2">
                  <div className="p-3 rounded bg-red-500/20 text-red-200 text-xs border border-red-500/30 flex items-start gap-2">
                      <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                      {error}
                  </div>
                  {diagnostic && (
                      <div className="p-3 rounded bg-yellow-500/10 text-yellow-200 text-xs border border-yellow-500/20 flex items-start gap-2 animate-in fade-in">
                          <Lightbulb size={14} className="shrink-0 mt-0.5 text-yellow-400" />
                          <div className="flex-1">
                              <strong>Insight:</strong> {diagnostic}
                          </div>
                      </div>
                  )}
              </div>
          )}

          {result && (
              <div className="p-3 rounded bg-green-500/10 border border-green-500/20">
                  <div className="text-xs font-bold text-green-400 mb-2 uppercase tracking-wide">Path Found ({result.length} nodes)</div>
                  <div className="text-xs space-y-1 max-h-40 overflow-y-auto custom-scrollbar pr-1">
                      {result.map((step, i) => (
                          <div key={i} className="flex items-center gap-2 group">
                              <span className="opacity-40 font-mono w-4 text-right text-[10px]">{i+1}.</span>
                              <span className={`truncate ${i === 0 || i === result.length - 1 ? "font-bold text-slate-200" : "text-slate-400"}`}>{step}</span>
                          </div>
                      ))}
                  </div>
              </div>
          )}
      </div>
    </div>
  );
};

export default AnalysisPanel;
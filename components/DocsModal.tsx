import React from 'react';
import { X, FileJson, FileCode, Network, Share2, GitCommit, GitGraph, Circle, Eye, BookOpen, Compass, TrendingUp, Route, ArrowRight } from 'lucide-react';
import { GraphTheme } from '../types';

interface DocsModalProps {
  onClose: () => void;
  theme: GraphTheme;
}

const DocsModal: React.FC<DocsModalProps> = ({ onClose, theme }) => {
  const examples = [
    {
      title: "Dependency Graph (Explicit)",
      format: "JSON",
      icon: <Network size={18} className="text-blue-400" />,
      description: "Best for defining strict node lists and connections. Supports arbitrary data fields per node.",
      code: `{
  "nodes": [
    { 
      "id": "Auth Service", 
      "group": "backend", 
      "status": "active",
      "version": "1.2.0" 
    },
    { 
      "id": "User DB", 
      "group": "database", 
      "type": "postgres" 
    }
  ],
  "links": [
    { "source": "Auth Service", "target": "User DB" }
  ]
}`
    },
    {
      title: "Hierarchy / Tree",
      format: "YAML",
      icon: <Share2 size={18} className="text-emerald-400" />,
      description: "Ideal for organizational charts, file systems, or recursive dependencies.",
      code: `id: Root System
group: core
maintainer: "DevOps Team"
children:
  - id: Subsystem A
    status: "healthy"
    children:
      - id: Worker 1
      - id: Worker 2
  - id: Subsystem B
    status: "warning"
    dependencies:
      - "Subsystem A"`
    },
    {
      title: "Knowledge Graph (Object)",
      format: "JSON",
      icon: <FileCode size={18} className="text-purple-400" />,
      description: "Uses object keys as relationships. Great for quick prototyping.",
      code: `{
  "Project Alpha": {
    "manager": "Alice",
    "timeline": "Q3 2024",
    "tasks": [
      "Design",
      "Development",
      "Testing"
    ],
    "dependencies": {
      "External API": {
        "status": "stable"
      }
    }
  }
}`
    }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div 
        className="relative w-full max-w-4xl max-h-[90vh] rounded-xl shadow-2xl overflow-hidden flex flex-col"
        style={{ backgroundColor: theme.backgroundColor, color: theme.textColor, borderColor: theme.linkColor }}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: theme.linkColor }}>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Network className="text-blue-500" />
            GraphMind Help & Documentation
          </h2>
          <button 
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-700/20 transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
          
          <div className="prose max-w-none dark:prose-invert">
            <p className="opacity-80 text-sm">
              GraphMind Visualizer is a tool for exploring complex relationships. Upload your data to see it come to life, 
              or use the built-in AI tools to understand it better.
            </p>
          </div>

          {/* Visualization Modes Section */}
          <div className="p-4 rounded-lg bg-indigo-500/10 border border-indigo-500/20">
              <div className="flex items-center gap-2 mb-4">
                <Eye size={18} className="text-indigo-400" />
                <h3 className="font-bold text-sm uppercase tracking-wide text-indigo-300">Visualization Modes</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-slate-900/40 p-3 rounded border border-slate-700/50 hover:bg-slate-900/60 transition">
                    <div className="flex items-center gap-2 mb-2 text-blue-400 font-bold text-xs uppercase">
                    <Share2 size={14} /> Force Directed
                    </div>
                    <p className="text-xs opacity-80 leading-relaxed">
                    Physical simulation where nodes float freely. Best for exploring <strong>relationships, clusters, and complex networks</strong> without strict structure.
                    </p>
                </div>
                <div className="bg-slate-900/40 p-3 rounded border border-slate-700/50 hover:bg-slate-900/60 transition">
                    <div className="flex items-center gap-2 mb-2 text-emerald-400 font-bold text-xs uppercase">
                    <GitGraph size={14} /> Tree
                    </div>
                    <p className="text-xs opacity-80 leading-relaxed">
                    Strict left-to-right hierarchy. Best for <strong>file systems, timelines, and organizational charts</strong> where depth and parent-child order matters.
                    </p>
                </div>
                <div className="bg-slate-900/40 p-3 rounded border border-slate-700/50 hover:bg-slate-900/60 transition">
                    <div className="flex items-center gap-2 mb-2 text-purple-400 font-bold text-xs uppercase">
                    <Circle size={14} /> Radial
                    </div>
                    <p className="text-xs opacity-80 leading-relaxed">
                    Circular hierarchy. Efficient use of space. Best for <strong>large, deep trees</strong> where you want to see the "leaves" of the tree all at once.
                    </p>
                </div>
              </div>
          </div>

          {/* Algorithms Section */}
          <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
              <div className="flex items-center gap-2 mb-4">
                <BookOpen size={18} className="text-emerald-400" />
                <h3 className="font-bold text-sm uppercase tracking-wide text-emerald-300">Graph Theory & Algorithms</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  
                  <div className="bg-slate-900/40 p-3 rounded border border-slate-700/50">
                    <div className="flex items-center gap-2 mb-2 text-blue-400 font-bold text-xs uppercase">
                        <ArrowRight size={14} /> BFS (Breadth-First)
                    </div>
                    <p className="text-xs opacity-80 leading-relaxed">
                        Explores layer by layer. Guarantees the path with the <strong>fewest hops</strong> (edges). Use this to see degrees of separation.
                    </p>
                  </div>

                  <div className="bg-slate-900/40 p-3 rounded border border-slate-700/50">
                    <div className="flex items-center gap-2 mb-2 text-indigo-400 font-bold text-xs uppercase">
                        <TrendingUp size={14} /> Dijkstra
                    </div>
                    <p className="text-xs opacity-80 leading-relaxed">
                        Calculates the <strong>lowest cost</strong> path. It adds up the 'value' (e.g., kilometers, latency) of links to find the most efficient route.
                    </p>
                  </div>

                  <div className="bg-slate-900/40 p-3 rounded border border-slate-700/50">
                    <div className="flex items-center gap-2 mb-2 text-purple-400 font-bold text-xs uppercase">
                        <Compass size={14} /> A* (A-Star)
                    </div>
                    <p className="text-xs opacity-80 leading-relaxed">
                        An informed search. It uses a <strong>heuristic</strong> (visual distance to target) to guess the best path. Highly efficient for spatial maps and navigation.
                    </p>
                  </div>

                   <div className="bg-slate-900/40 p-3 rounded border border-slate-700/50">
                    <div className="flex items-center gap-2 mb-2 text-slate-400 font-bold text-xs uppercase">
                        <Route size={14} /> DFS (Depth-First)
                    </div>
                    <p className="text-xs opacity-80 leading-relaxed">
                        Explores deep into branches before backtracking. Useful for maze solving or checking connectivity, but <strong>does not</strong> guarantee the shortest path.
                    </p>
                  </div>

              </div>
          </div>

          <div className="p-4 rounded-lg bg-slate-500/10 border border-slate-500/20">
             <div className="flex items-center gap-2 mb-2">
                <GitCommit size={18} className="text-blue-400" />
                <h3 className="font-bold text-sm uppercase tracking-wide">ADR-001: Visualizing Directionality</h3>
             </div>
             <p className="text-sm opacity-80 mb-2">
                <strong>Context:</strong> Users need to distinguish between "depends on" (Dependency Tree) and "contains" (Source Tree) relationships. 
             </p>
             <ul className="list-disc list-inside text-sm opacity-80 space-y-1 ml-2">
                 <li><strong>Arrow Direction:</strong> Always flows from <code>Source</code> to <code>Target</code>.</li>
                 <li><strong>Dependency Graph:</strong> Arrows point <em>towards</em> the dependency (e.g., App -> Database).</li>
                 <li><strong>Hierarchy/Tree:</strong> Arrows point <em>towards</em> the child (e.g., Folder -> File).</li>
             </ul>
          </div>

          <div className="space-y-4">
             <h3 className="font-bold text-sm uppercase tracking-wide opacity-70">Supported Data Formats</h3>
             <div className="grid md:grid-cols-2 gap-6">
                {examples.map((ex, i) => (
                <div 
                    key={i} 
                    className="border rounded-lg overflow-hidden flex flex-col"
                    style={{ borderColor: theme.linkColor }}
                >
                    <div className="p-4 bg-slate-700/10 border-b flex items-center gap-2" style={{ borderColor: theme.linkColor }}>
                    {ex.icon}
                    <span className="font-boADR-001: Visualizing Directionality
 Visualizing Directionality
ld text-sm">{ex.title}</span>
                    <span className="ml-auto text-[10px] px-2 py-0.5 rounded bg-slate-500/20 uppercase font-mono font-bold">
                        {ex.format}
                    </span>
                    </div>
                    <div className="p-4 flex-1 flex flex-col gap-3">
                    <p className="text-xs opacity-70">{ex.description}</p>
                    <div className="relative group mt-auto">
                        <pre className="text-[10px] p-3 rounded-md overflow-x-auto font-mono bg-slate-900/50 border border-slate-700/50 leading-relaxed">
                        <code className="text-blue-300">{ex.code}</code>
                        </pre>
                    </div>
                    </div>
                </div>
                ))}
            </div>
          </div>

        </div>
        
        <div className="p-4 border-t bg-slate-500/5 flex justify-end" style={{ borderColor: theme.linkColor }}>
          <button 
            onClick={onClose}
            className="px-6 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default DocsModal;
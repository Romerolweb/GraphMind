
import React from 'react';
import { X, FileJson, FileCode, Network, Share2, GitCommit, GitGraph, Circle, Eye, BookOpen, Compass, TrendingUp, Route, ArrowRight, Shield, Code, Settings } from 'lucide-react';
import { GraphTheme } from '../types';

interface DocsModalProps {
  onClose: () => void;
  theme: GraphTheme;
}

const DocsModal: React.FC<DocsModalProps> = ({ onClose, theme }) => {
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
          
          {/* Auth Architecture Section */}
          <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20">
              <div className="flex items-center gap-2 mb-4">
                <Shield size={18} className="text-blue-400" />
                <h3 className="font-bold text-sm uppercase tracking-wide text-blue-300">Decoupled Authentication Architecture</h3>
              </div>
              <div className="space-y-4">
                  <p className="text-xs opacity-80 leading-relaxed">
                    GraphMind uses a <strong>Provider Pattern</strong> to handle authentication. This means the UI doesn't care if you use Firebase, Auth0, or a custom Mock service.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-slate-900/40 p-3 rounded border border-slate-700/50">
                        <div className="flex items-center gap-2 mb-2 text-blue-400 font-bold text-[10px] uppercase">
                            <Code size={14} /> IAuthProvider Interface
                        </div>
                        <p className="text-[10px] opacity-70">
                            A strict TypeScript contract that every new auth service must follow. Located in <code>services/auth/types.ts</code>.
                        </p>
                    </div>
                    <div className="bg-slate-900/40 p-3 rounded border border-slate-700/50">
                        <div className="flex items-center gap-2 mb-2 text-orange-400 font-bold text-[10px] uppercase">
                            <Settings size={14} /> AuthService Factory
                        </div>
                        <p className="text-[10px] opacity-70">
                            Central registry to switch providers. To enable Firebase, simply change the type in <code>services/auth/authService.ts</code>.
                        </p>
                    </div>
                  </div>
              </div>
          </div>

          <div className="p-4 rounded-lg bg-indigo-500/10 border border-indigo-500/20">
              <div className="flex items-center gap-2 mb-4">
                <Eye size={18} className="text-indigo-400" />
                <h3 className="font-bold text-sm uppercase tracking-wide text-indigo-300">Visualization Modes</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-slate-900/40 p-3 rounded border border-slate-700/50">
                    <div className="flex items-center gap-2 mb-2 text-blue-400 font-bold text-xs uppercase">
                    <Share2 size={14} /> Force Directed
                    </div>
                    <p className="text-xs opacity-80 leading-relaxed">Physical simulation where nodes float freely. Best for clusters.</p>
                </div>
                <div className="bg-slate-900/40 p-3 rounded border border-slate-700/50">
                    <div className="flex items-center gap-2 mb-2 text-emerald-400 font-bold text-xs uppercase">
                    <GitGraph size={14} /> Tree
                    </div>
                    <p className="text-xs opacity-80 leading-relaxed">Strict hierarchy for file systems and org charts.</p>
                </div>
                <div className="bg-slate-900/40 p-3 rounded border border-slate-700/50">
                    <div className="flex items-center gap-2 mb-2 text-purple-400 font-bold text-xs uppercase">
                    <Circle size={14} /> Radial
                    </div>
                    <p className="text-xs opacity-80 leading-relaxed">Circular hierarchy. Efficient use of space for deep trees.</p>
                </div>
              </div>
          </div>

          <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
              <div className="flex items-center gap-2 mb-4">
                <BookOpen size={18} className="text-emerald-400" />
                <h3 className="font-bold text-sm uppercase tracking-wide text-emerald-300">Algorithms</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs opacity-80">
                  <div className="flex items-start gap-2"><ArrowRight className="text-blue-400 shrink-0" size={14} /> <strong>BFS:</strong> Fewest hops. Social degrees of separation.</div>
                  <div className="flex items-start gap-2"><TrendingUp className="text-indigo-400 shrink-0" size={14} /> <strong>Dijkstra:</strong> Lowest total weight. Logistics.</div>
                  <div className="flex items-start gap-2"><Compass className="text-purple-400 shrink-0" size={14} /> <strong>A*:</strong> Spatial search using visual coordinates.</div>
                  <div className="flex items-start gap-2"><Route className="text-slate-400 shrink-0" size={14} /> <strong>DFS:</strong> Maze exploration (no shortest path guarantee).</div>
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

import React from 'react';
import { Mic, Search, BookOpen, Flag, Target, GitPullRequest } from 'lucide-react';
import { GraphNode } from '../types';

interface ContextMenuProps {
  x: number;
  y: number;
  node: GraphNode;
  onSearch: () => void;
  onVoice: () => void;
  onViewInfo: () => void;
  onSetStartNode: () => void;
  onSetEndNode: () => void;
  onAnnotate: () => void; // New Action
  onClose: () => void;
}

const ContextMenu: React.FC<ContextMenuProps> = ({ 
    x, y, node, onSearch, onVoice, onViewInfo, onSetStartNode, onSetEndNode, onAnnotate, onClose 
}) => {
  const hasStoredInfo = !!node.explanation;

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div 
        className="fixed z-50 bg-slate-800 border border-slate-600 rounded-lg shadow-xl py-1 w-56 overflow-hidden animate-in fade-in zoom-in-95 duration-100"
        style={{ top: y, left: x }}
      >
        <div className="px-4 py-1.5 text-xs font-semibold text-slate-500 border-b border-slate-700 mb-1 truncate">
            Actions for "{node.id}"
        </div>

        {/* Pathfinding Shortcuts */}
        <button 
            onClick={() => { onSetStartNode(); onClose(); }}
            className="w-full text-left px-4 py-2 text-sm text-slate-200 hover:bg-slate-700 flex items-center gap-2 transition"
        >
            <Flag size={14} className="text-yellow-400" />
            Set as Start Node
        </button>
        <button 
            onClick={() => { onSetEndNode(); onClose(); }}
            className="w-full text-left px-4 py-2 text-sm text-slate-200 hover:bg-slate-700 flex items-center gap-2 transition"
        >
            <Target size={14} className="text-green-400" />
            Set as End Node
        </button>
        
        <div className="border-t border-slate-700 my-1"></div>

        {/* Annotation */}
        <button 
            onClick={() => { onAnnotate(); onClose(); }}
            className="w-full text-left px-4 py-2 text-sm text-slate-200 hover:bg-slate-700 flex items-center gap-2 transition"
        >
            <GitPullRequest size={14} className="text-orange-400" />
            Add Related Concept
        </button>

        <div className="border-t border-slate-700 my-1"></div>

        {hasStoredInfo && (
            <button 
                onClick={() => { onViewInfo(); onClose(); }}
                className="w-full text-left px-4 py-2 text-sm text-slate-200 hover:bg-slate-700 flex items-center gap-2 transition"
            >
                <BookOpen size={14} className="text-emerald-400" />
                View Saved Info
            </button>
        )}

        <button 
            onClick={() => { onSearch(); onClose(); }}
            className="w-full text-left px-4 py-2 text-sm text-slate-200 hover:bg-slate-700 flex items-center gap-2 transition"
        >
            <Search size={14} className="text-blue-400" />
            {hasStoredInfo ? "Update Info (Search)" : "Explain (Text)"}
        </button>
        
        <button 
            onClick={() => { onVoice(); onClose(); }}
            className="w-full text-left px-4 py-2 text-sm text-slate-200 hover:bg-slate-700 flex items-center gap-2 transition"
        >
            <Mic size={14} className="text-red-400" />
            Ask Live Assistant
        </button>
      </div>
    </>
  );
};

export default ContextMenu;
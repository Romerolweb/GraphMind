import React, { useState } from 'react';
import { X, Sparkles, Loader2, Circle, Share2 } from 'lucide-react';
import { GraphData, GraphTheme } from '../types';
import { generateKnowledgeGraph } from '../services/geminiService';

interface StudyPanelProps {
  theme: GraphTheme;
  onClose: () => void;
  onGraphGenerated: (data: GraphData) => void;
}

const StudyPanel: React.FC<StudyPanelProps> = ({ theme, onClose, onGraphGenerated }) => {
  const [text, setText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'full' | 'entities'>('full');

  const handleGenerate = async () => {
    if (!text.trim()) return;
    setIsLoading(true);
    setError(null);
    try {
        const graph = await generateKnowledgeGraph(text, mode);
        onGraphGenerated(graph);
    } catch (e) {
        setError("Failed to extract graph. Please try again.");
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <div 
        className="absolute top-20 left-4 w-96 rounded-lg shadow-xl border overflow-hidden flex flex-col animate-in slide-in-from-left-10 z-20 max-h-[85vh] flex"
        style={{ backgroundColor: theme.backgroundColor, borderColor: theme.linkColor, color: theme.textColor }}
    >
      <div className="p-3 border-b flex justify-between items-center bg-slate-500/10 shrink-0" style={{ borderColor: theme.linkColor }}>
        <h3 className="font-semibold text-sm flex items-center gap-2">
            <Sparkles size={16} className="text-blue-400" />
            Study Mode: Text-to-Graph
        </h3>
        <button onClick={onClose} className="hover:text-red-400"><X size={16} /></button>
      </div>

      <div className="p-4 flex-1 flex flex-col gap-4">
          <div className="text-xs opacity-70 leading-relaxed">
              Paste a paragraph of text below. Gemini will extract key entities and their relationships to build a Knowledge Graph.
          </div>
          
          <div className="flex gap-2 p-1 bg-slate-500/10 rounded-lg">
              <button 
                onClick={() => setMode('full')}
                className={`flex-1 flex items-center justify-center gap-2 py-1.5 text-xs font-medium rounded-md transition ${mode === 'full' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
              >
                  <Share2 size={12} /> Full Graph
              </button>
              <button 
                onClick={() => setMode('entities')}
                className={`flex-1 flex items-center justify-center gap-2 py-1.5 text-xs font-medium rounded-md transition ${mode === 'entities' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
              >
                  <Circle size={12} /> Entities Only
              </button>
          </div>
          
          <textarea 
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={mode === 'full' ? "e.g. Mitochondria are the powerhouses of the cell..." : "e.g. List of key actors in the movie..."}
            className="w-full flex-1 p-3 rounded bg-slate-900/50 border border-slate-700 text-sm outline-none focus:ring-1 focus:ring-blue-500 resize-none min-h-[200px]"
            style={{ color: theme.textColor }}
          />

          {error && (
              <div className="text-xs text-red-400 bg-red-500/10 p-2 rounded">
                  {error}
              </div>
          )}

          <button 
            onClick={handleGenerate}
            disabled={isLoading || !text.trim()}
            className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm transition shadow-lg flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
              {isLoading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
              {isLoading ? "Analyzing..." : `Extract ${mode === 'full' ? 'Knowledge' : 'Entities'}`}
          </button>
      </div>
    </div>
  );
};

export default StudyPanel;
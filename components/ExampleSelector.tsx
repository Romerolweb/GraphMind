import React, { useState } from 'react';
import { Layers, X, ChevronRight, FileJson, FileCode } from 'lucide-react';
import { EXAMPLE_GRAPHS } from '../testdata/samples';
import { GraphTheme, ExampleGraph } from '../types';

interface ExampleSelectorProps {
  onSelect: (example: ExampleGraph) => void;
  theme: GraphTheme;
}

const ExampleSelector: React.FC<ExampleSelectorProps> = ({ onSelect, theme }) => {
  const [isOpen, setIsOpen] = useState(false);

  // Group by category
  const categories = Array.from(new Set(EXAMPLE_GRAPHS.map(e => e.category)));

  return (
    <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end">
      {isOpen && (
        <div 
          className="mb-4 w-72 rounded-xl shadow-2xl overflow-hidden border transition-all animate-in fade-in slide-in-from-bottom-5"
          style={{ 
            backgroundColor: theme.backgroundColor, 
            borderColor: theme.linkColor,
            color: theme.textColor
          }}
        >
          <div className="p-3 border-b flex justify-between items-center bg-slate-500/10" style={{ borderColor: theme.linkColor }}>
            <h3 className="font-semibold text-sm">Example Graphs</h3>
            <button onClick={() => setIsOpen(false)} className="hover:text-blue-400"><X size={16} /></button>
          </div>
          
          <div className="max-h-80 overflow-y-auto custom-scrollbar">
            {categories.map(cat => (
              <div key={cat} className="p-2">
                <h4 className="text-xs font-bold opacity-50 uppercase tracking-wider mb-2 ml-2">{cat}</h4>
                <div className="space-y-1">
                  {EXAMPLE_GRAPHS.filter(e => e.category === cat).map((ex, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        onSelect(ex);
                        setIsOpen(false);
                      }}
                      className="w-full text-left p-2 rounded-lg hover:bg-slate-500/10 transition flex items-center gap-3 group"
                    >
                      <div className="p-2 rounded bg-slate-500/20 text-blue-400">
                         {ex.format === 'json' ? <FileJson size={14} /> : <FileCode size={14} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">{ex.name}</div>
                        <div className="text-xs opacity-60 truncate">{ex.description}</div>
                      </div>
                      <ChevronRight size={14} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="p-2 bg-slate-500/5 text-center text-[10px] opacity-50 border-t" style={{ borderColor: theme.linkColor }}>
             Examples are local & safe
          </div>
        </div>
      )}

      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-12 h-12 rounded-full shadow-lg flex items-center justify-center transition-all transform hover:scale-105 active:scale-95"
        style={{ 
          backgroundColor: isOpen ? '#3b82f6' : theme.backgroundColor, // Blue if open
          color: isOpen ? '#ffffff' : theme.textColor,
          border: `1px solid ${theme.linkColor}`
        }}
        title="Load Examples"
      >
        {isOpen ? <X size={24} /> : <Layers size={24} />}
      </button>
    </div>
  );
};

export default ExampleSelector;
import React from 'react';
import { SearchResult, GraphNode } from '../types';
import { ExternalLink, Search, X, Database } from 'lucide-react';

interface InfoPanelProps {
  node: GraphNode | null;
  searchResult: SearchResult | null;
  isLoading: boolean;
  onClose: () => void;
}

const InfoPanel: React.FC<InfoPanelProps> = ({ node, searchResult, isLoading, onClose }) => {
  if (!node) return null;

  // Filter out internal D3 keys for cleaner display if we are iterating
  const getDisplayData = (data: any) => {
      if (!data) return null;
      // If data is just a string or number, return it
      if (typeof data !== 'object') return data;
      return data;
  };

  const displayData = getDisplayData(node.data);

  return (
    <div className="absolute top-4 right-4 bottom-4 w-80 bg-slate-800/95 backdrop-blur shadow-xl border border-slate-700 rounded-lg flex flex-col overflow-hidden transform transition-transform duration-300">
      <div className="p-4 border-b border-slate-700 flex justify-between items-center bg-slate-800">
        <div className="flex flex-col overflow-hidden">
            <h2 className="font-bold text-lg truncate pr-2 text-white">{node.id}</h2>
            <span className="text-xs text-slate-400 font-mono">{node.group}</span>
        </div>
        <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-700 shrink-0">
            <X size={18} />
        </button>
      </div>

      <div className="p-4 overflow-y-auto flex-1 custom-scrollbar">
        {displayData && (
            <div className="mb-6">
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                    <Database size={12} />
                    Metadata
                </h3>
                <div className="bg-slate-900/50 p-3 rounded border border-slate-700/50">
                    {typeof displayData === 'object' ? (
                        <div className="space-y-2">
                            {Object.entries(displayData).map(([key, value]) => (
                                <div key={key} className="flex flex-col">
                                    <span className="text-xs text-blue-400 font-mono">{key}:</span>
                                    <span className="text-xs text-slate-300 whitespace-pre-wrap pl-2">
                                        {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <pre className="text-xs text-slate-300 whitespace-pre-wrap font-mono">
                            {String(displayData)}
                        </pre>
                    )}
                </div>
            </div>
        )}

        <div>
             <h3 className="text-xs font-semibold text-blue-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <Search size={14} /> Gemini Knowledge
             </h3>
             
             {isLoading ? (
                 <div className="space-y-3 animate-pulse">
                     <div className="h-4 bg-slate-700 rounded w-3/4"></div>
                     <div className="h-4 bg-slate-700 rounded w-full"></div>
                     <div className="h-4 bg-slate-700 rounded w-5/6"></div>
                 </div>
             ) : searchResult ? (
                 <div className="space-y-4">
                     <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">
                         {searchResult.text}
                     </p>
                     
                     {searchResult.sources && searchResult.sources.length > 0 && (
                         <div className="mt-4 pt-4 border-t border-slate-700">
                             <h4 className="text-xs font-semibold text-slate-500 mb-2">Sources</h4>
                             <ul className="space-y-2">
                                 {searchResult.sources.map((source, idx) => (
                                     <li key={idx}>
                                         <a 
                                            href={source.uri} 
                                            target="_blank" 
                                            rel="noopener noreferrer"
                                            className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 hover:underline truncate"
                                            title={source.title}
                                         >
                                             <ExternalLink size={10} className="shrink-0" />
                                             {source.title || source.uri}
                                         </a>
                                     </li>
                                 ))}
                             </ul>
                         </div>
                     )}
                 </div>
             ) : (
                 <p className="text-sm text-slate-500 italic">Double-click the node to load external information.</p>
             )}
        </div>
      </div>
    </div>
  );
};

export default InfoPanel;

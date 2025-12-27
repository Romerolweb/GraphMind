
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Upload, Download, Settings, Sun, Moon, ChevronDown, HelpCircle, FileJson, FileCode, Image as ImageIcon, Search as SearchIcon, X, GitGraph, Share2, Circle, PenTool, Sparkles } from 'lucide-react';
import GraphCanvas from './components/GraphCanvas';
import InfoPanel from './components/InfoPanel';
import LiveAudioModal from './components/LiveAudioModal';
import ContextMenu from './components/ContextMenu';
import DocsModal from './components/DocsModal';
import ExampleSelector from './components/ExampleSelector';
import AnalysisPanel from './components/AnalysisPanel';
import StudyPanel from './components/StudyPanel';
import AuthStatus from './components/Auth/AuthStatus';
import { AuthProvider } from './context/AuthContext';
import { parseFileContent } from './services/parserService';
import { searchForNodeExplanation } from './services/geminiService';
import { GraphData, GraphNode, GraphLink, SearchResult, FileType, LayoutType, ExampleGraph } from './types';
import { DEFAULT_GRAPH_DATA, DARK_THEME, LIGHT_THEME, LAYOUTS } from './constants';
import { dump } from 'js-yaml';

const AppContent: React.FC = () => {
  const [data, setData] = useState<GraphData>(DEFAULT_GRAPH_DATA);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [searchResult, setSearchResult] = useState<SearchResult | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [showLiveModal, setShowLiveModal] = useState(false);
  const [showDocsModal, setShowDocsModal] = useState(false);
  const [showAnalysisPanel, setShowAnalysisPanel] = useState(false);
  const [showStudyPanel, setShowStudyPanel] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number, y: number, node: GraphNode } | null>(null);
  const [dimensions, setDimensions] = useState({ width: window.innerWidth, height: window.innerHeight });
  const [themeMode, setThemeMode] = useState<'dark' | 'light'>('dark');
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedPath, setHighlightedPath] = useState<string[] | null>(null);
  const [layout, setLayout] = useState<LayoutType>(LAYOUTS.FORCE as LayoutType);

  // Lifted Analysis State
  const [analysisStartNode, setAnalysisStartNode] = useState<string>('');
  const [analysisEndNode, setAnalysisEndNode] = useState<string>('');

  const containerRef = useRef<HTMLDivElement>(null);

  const currentTheme = themeMode === 'dark' ? DARK_THEME : LIGHT_THEME;

  useEffect(() => {
    const handleResize = () => {
       if (containerRef.current) {
         setDimensions({
            width: containerRef.current.offsetWidth,
            height: containerRef.current.offsetHeight
         });
       }
    };
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const selectedNodeNeighbors = useMemo(() => {
    if (!selectedNode) return [];
    const connectedIds = new Set<string>();
    
    if (data.links) {
        data.links.forEach(l => {
          if (!l) return;
          const sourceId = typeof l.source === 'object' ? (l.source as GraphNode).id : l.source as string;
          const targetId = typeof l.target === 'object' ? (l.target as GraphNode).id : l.target as string;
          
          if (sourceId === selectedNode.id) connectedIds.add(targetId);
          if (targetId === selectedNode.id) connectedIds.add(sourceId);
        });
    }
    
    return data.nodes.filter(n => connectedIds.has(n.id));
  }, [selectedNode, data]);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      const type = file.name.endsWith('.yaml') || file.name.endsWith('.yml') ? FileType.YAML : (file.name.endsWith('.txt') ? FileType.TXT : FileType.JSON);
      try {
        const graph = parseFileContent(content, type as any);
        setData(graph);
        setHighlightedPath(null);
        setAnalysisStartNode('');
        setAnalysisEndNode('');
      } catch (err) {
        alert((err as Error).message);
      }
    };
    reader.readAsText(file);
  };

  const loadExample = (example: ExampleGraph) => {
      try {
          const type = example.format === 'json' ? FileType.JSON : FileType.YAML;
          const graph = parseFileContent(example.content, type);
          setData(graph);
          setSearchQuery('');
          setSelectedNode(null);
          setHighlightedPath(null);
          setAnalysisStartNode('');
          setAnalysisEndNode('');
      } catch (e) {
          console.error("Failed to load example", e);
      }
  };

  const handleExport = (format: 'png' | 'jpeg' | 'svg' | 'json' | 'yaml') => {
     setShowExportMenu(false);

     if (format === 'json' || format === 'yaml') {
        const cleanNodes = data.nodes.map(n => {
            const { index, x, y, vx, vy, fx, fy, neighbors, explanation, ...rest } = n;
            return rest; 
        });

        const cleanLinks = (data.links || []).filter(l => l).map(l => ({
            source: typeof l.source === 'object' ? (l.source as GraphNode).id : l.source,
            target: typeof l.target === 'object' ? (l.target as GraphNode).id : l.target,
            value: l.value,
            type: l.type,
            label: l.label,
            metadata: l.metadata
        }));

        const exportObj = { nodes: cleanNodes, links: cleanLinks };
        let content = '';
        let type = '';

        if (format === 'json') {
            content = JSON.stringify(exportObj, null, 2);
            type = 'application/json';
        } else {
            content = dump(exportObj);
            type = 'text/yaml';
        }

        const blob = new Blob([content], { type });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.download = `graph_export.${format}`;
        a.href = url;
        a.click();
        URL.revokeObjectURL(url);
        return;
     }

     const svg = document.getElementById('graph-export-target');
     if (!svg) return;
     
     const serializer = new XMLSerializer();
     const source = serializer.serializeToString(svg);
     const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
     const url = URL.createObjectURL(blob);

     if (format === 'svg') {
         const a = document.createElement('a');
         a.download = 'graph.svg';
         a.href = url;
         a.click();
         URL.revokeObjectURL(url);
         return;
     }
     
     const img = new Image();
     img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = 2; 
        canvas.width = dimensions.width * scale;
        canvas.height = dimensions.height * scale;
        
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.scale(scale, scale);
            ctx.fillStyle = currentTheme.backgroundColor;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0);
            const a = document.createElement('a');
            a.download = `graph.${format}`;
            a.href = canvas.toDataURL(`image/${format}`, 0.9);
            a.click();
        }
        URL.revokeObjectURL(url);
     };
     img.src = url;
  };

  const handleFetchExplanation = async (node: GraphNode) => {
    setIsSearching(true);
    setSearchResult(null); 
    const result = await searchForNodeExplanation(node.id, node.data);
    const timestampedResult = { ...result, timestamp: Date.now() };
    setSearchResult(timestampedResult);
    setIsSearching(false);
    setData(prev => ({
        ...prev,
        nodes: prev.nodes.map(n => n.id === node.id ? { ...n, explanation: timestampedResult } : n)
    }));
    setSelectedNode(prev => prev && prev.id === node.id ? { ...prev, explanation: timestampedResult } : prev);
  };

  const onNodeClick = (node: GraphNode) => {
    setSelectedNode(node);
    setContextMenu(null);
    if (node.explanation) {
        setSearchResult(node.explanation);
        setIsSearching(false);
    } else {
        handleFetchExplanation(node);
    }
  };

  const onNodeRightClick = (node: GraphNode, x: number, y: number) => {
    setContextMenu({ x, y, node });
  };

  const startVoiceSession = () => {
    if (contextMenu) {
        setSelectedNode(contextMenu.node);
        setShowLiveModal(true);
        setContextMenu(null);
    }
  };

  const handleAnnotate = (sourceNode: GraphNode) => {
      const name = prompt("Enter the name of the new related concept:");
      if (!name) return;
      const relation = prompt("Enter the relationship (e.g., 'is a', 'contains'):") || "related to";
      
      const existingNode = data.nodes.find(n => n.id === name);
      let newNodes = [...data.nodes];
      
      if (!existingNode) {
          const newNode: GraphNode = {
              id: name,
              group: 'annotation',
              val: 8,
              metadata: { creator: 'human' }
          };
          newNodes.push(newNode);
      }

      const linkExists = data.links.some(l => {
          const s = typeof l.source === 'object' ? (l.source as GraphNode).id : l.source;
          const t = typeof l.target === 'object' ? (l.target as GraphNode).id : l.target;
          return s === sourceNode.id && t === name;
      });

      let newLinks = [...data.links];
      if (!linkExists) {
          const newLink: GraphLink = {
              source: sourceNode.id,
              target: name,
              label: relation,
              type: 'dependency', 
              metadata: { creator: 'human' },
              value: 5
          } as GraphLink;
          newLinks.push(newLink);
      }

      setData({
          nodes: newNodes,
          links: newLinks
      });
  };

  const handleLinkCreate = (sourceId: string, targetId: string) => {
      if (sourceId === targetId) return;
      
      const exists = data.links.some(l => {
          const s = typeof l.source === 'object' ? (l.source as GraphNode).id : l.source;
          const t = typeof l.target === 'object' ? (l.target as GraphNode).id : l.target;
          return s === sourceId && t === targetId;
      });

      if (exists) return;

      const newLink: GraphLink = {
          source: sourceId,
          target: targetId,
          type: 'dependency',
          label: 'related to', 
          metadata: { creator: 'human' },
          value: 1
      } as GraphLink;

      setData(prev => ({
          ...prev,
          links: [...prev.links, newLink]
      }));
  };

  return (
    <div className={`flex flex-col h-screen w-full font-sans transition-colors duration-300`}
         style={{ backgroundColor: currentTheme.backgroundColor, color: currentTheme.textColor }}>
      
      <header className="h-16 border-b flex items-center justify-between px-6 shrink-0 z-10 relative shadow-sm"
              style={{ borderColor: themeMode === 'dark' ? '#1e293b' : '#e2e8f0', backgroundColor: currentTheme.backgroundColor }}>
        <div className="flex items-center gap-2 mr-4">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg">
                <Settings className="text-white" size={20} />
            </div>
            <h1 className="text-xl font-bold tracking-tight hidden md:block">GraphMind</h1>
        </div>

        <div className="flex bg-slate-500/10 rounded-lg p-1 mr-4 border border-slate-500/20">
             <button 
                onClick={() => setLayout(LAYOUTS.FORCE as LayoutType)}
                className={`p-1.5 rounded-md transition ${layout === LAYOUTS.FORCE ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                title="Force Directed"
             >
                 <Share2 size={16} />
             </button>
             <button 
                onClick={() => setLayout(LAYOUTS.TREE as LayoutType)}
                className={`p-1.5 rounded-md transition ${layout === LAYOUTS.TREE ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                title="Tree"
             >
                 <GitGraph size={16} />
             </button>
             <button 
                onClick={() => setLayout(LAYOUTS.RADIAL as LayoutType)}
                className={`p-1.5 rounded-md transition ${layout === LAYOUTS.RADIAL ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                title="Radial"
             >
                 <Circle size={16} />
             </button>
        </div>

        <div className="flex-1 max-w-sm mx-4 relative hidden sm:block">
            <div className="relative">
                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                <input 
                    type="text" 
                    placeholder="Search..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-9 py-1.5 rounded-lg text-sm transition-all outline-none focus:ring-2 focus:ring-blue-500/50"
                    style={{ 
                        backgroundColor: themeMode === 'dark' ? '#0f172a' : '#f8fafc', 
                        border: `1px solid ${themeMode === 'dark' ? '#334155' : '#cbd5e1'}`,
                        color: themeMode === 'dark' ? '#f1f5f9' : '#1e293b'
                    }}
                />
            </div>
        </div>
        
        <div className="flex items-center gap-3">
             <button onClick={() => setShowStudyPanel(!showStudyPanel)} className={`p-2 rounded-full hover:bg-slate-700/20 transition ${showStudyPanel ? 'text-blue-400 bg-blue-500/10' : 'text-slate-400'}`} title="Study Mode">
                 <Sparkles size={18} />
             </button>
             <button onClick={() => setShowAnalysisPanel(!showAnalysisPanel)} className={`p-2 rounded-full hover:bg-slate-700/20 transition ${showAnalysisPanel ? 'text-purple-400 bg-purple-500/10' : 'text-slate-400'}`} title="Analysis">
                 <PenTool size={18} />
             </button>
             <button onClick={() => setShowDocsModal(true)} className="p-2 rounded-full hover:bg-slate-700/20 transition text-slate-400" title="Help">
                 <HelpCircle size={18} />
             </button>

             <div className="h-6 w-px bg-slate-700 mx-1 hidden md:block"></div>

             <AuthStatus />

             <button onClick={() => setThemeMode(prev => prev === 'dark' ? 'light' : 'dark')} className="p-2 rounded-full hover:bg-slate-700/20 transition text-slate-400">
                 {themeMode === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
             </button>
        </div>
      </header>

      <main className="flex-1 relative overflow-hidden" ref={containerRef}>
        <GraphCanvas 
            data={data}
            width={dimensions.width}
            height={dimensions.height}
            theme={currentTheme}
            layout={layout}
            searchQuery={searchQuery}
            highlightedPath={highlightedPath}
            onNodeClick={onNodeClick}
            onNodeRightClick={onNodeRightClick}
            onBackgroundClick={() => {
                setSelectedNode(null);
                setContextMenu(null);
            }}
            onLinkCreate={handleLinkCreate}
        />

        {selectedNode && !showLiveModal && (
            <InfoPanel 
                node={selectedNode}
                searchResult={searchResult}
                isLoading={isSearching}
                onClose={() => setSelectedNode(null)}
            />
        )}
        
        {showAnalysisPanel && (
            <AnalysisPanel 
                data={data}
                theme={currentTheme}
                onClose={() => setShowAnalysisPanel(false)}
                onPathFound={(path) => setHighlightedPath(path)}
                startNode={analysisStartNode}
                endNode={analysisEndNode}
                setStartNode={setAnalysisStartNode}
                setEndNode={setAnalysisEndNode}
            />
        )}
        
        {showStudyPanel && (
            <StudyPanel 
                theme={currentTheme}
                onClose={() => setShowStudyPanel(false)}
                onGraphGenerated={(newData) => {
                    setData(newData);
                    setLayout(LAYOUTS.FORCE as LayoutType);
                }}
            />
        )}

        <ExampleSelector onSelect={loadExample} theme={currentTheme} />
      </main>

      {contextMenu && (
          <ContextMenu 
            x={contextMenu.x}
            y={contextMenu.y}
            node={contextMenu.node}
            onSearch={() => {
                setSelectedNode(contextMenu.node);
                handleFetchExplanation(contextMenu.node);
            }}
            onVoice={startVoiceSession}
            onViewInfo={() => {
                setSelectedNode(contextMenu.node);
                setSearchResult(contextMenu.node.explanation || null);
            }}
            onSetStartNode={() => {
                setAnalysisStartNode(contextMenu.node.id);
                setShowAnalysisPanel(true);
            }}
            onSetEndNode={() => {
                setAnalysisEndNode(contextMenu.node.id);
                setShowAnalysisPanel(true);
            }}
            onAnnotate={() => handleAnnotate(contextMenu.node)}
            onClose={() => setContextMenu(null)}
          />
      )}

      {showLiveModal && selectedNode && (
          <LiveAudioModal 
            node={selectedNode}
            neighbors={selectedNodeNeighbors}
            onClose={() => setShowLiveModal(false)}
          />
      )}

      {showDocsModal && <DocsModal onClose={() => setShowDocsModal(false)} theme={currentTheme} />}
    </div>
  );
};

const App: React.FC = () => (
  <AuthProvider>
    <AppContent />
  </AuthProvider>
);

export default App;

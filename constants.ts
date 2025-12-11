import { GraphTheme, GraphNode, GraphData } from './types';

export const GEMINI_SEARCH_MODEL = 'gemini-2.5-flash';
export const GEMINI_LIVE_MODEL = 'gemini-2.5-flash-native-audio-preview-09-2025';

export const LAYOUTS = {
  FORCE: 'force',
  TREE: 'tree',
  RADIAL: 'radial',
} as const;

export const DEFAULT_GRAPH_DATA: GraphData = {
  nodes: [
    { id: "Root", group: "main", val: 20 },
    { id: "Dependency A", group: "dep", val: 10 },
    { id: "Dependency B", group: "dep", val: 10 },
    { id: "Leaf 1", group: "leaf", val: 5 },
    { id: "Leaf 2", group: "leaf", val: 5 },
  ],
  links: [
    { source: "Root", target: "Dependency A", type: "hierarchy" },
    { source: "Root", target: "Dependency B", type: "hierarchy" },
    { source: "Dependency A", target: "Leaf 1", type: "hierarchy" },
    { source: "Dependency B", target: "Leaf 2", type: "hierarchy" },
    { source: "Leaf 1", target: "Leaf 2", type: "dependency" },
  ]
};

export const DARK_THEME: GraphTheme = {
  backgroundColor: '#0f172a', // slate-900
  nodeColor: (node: GraphNode) => {
    if (node.group === 'root' || node.group === 'main') return '#f59e0b'; // amber
    if (node.group === 'dependency' || node.group === 'dep') return '#3b82f6'; // blue
    if (node.group === 'leaf') return '#10b981'; // emerald
    if (node.group?.includes('remote') || node.group === 'action') return '#ec4899'; // pink for remote/actions
    return '#64748b'; // slate
  },
  linkColor: '#94a3b8',
  textColor: '#e2e8f0',
  nodeStrokeColor: '#ffffff',
  fontFamily: 'ui-sans-serif, system-ui, sans-serif',
  aiNodeColor: '#22d3ee', // Cyan-400
  humanNodeColor: '#fb923c', // Orange-400
};

export const LIGHT_THEME: GraphTheme = {
  backgroundColor: '#ffffff',
  nodeColor: (node: GraphNode) => {
    if (node.group === 'root' || node.group === 'main') return '#d97706'; 
    if (node.group === 'dependency' || node.group === 'dep') return '#2563eb';
    if (node.group?.includes('remote') || node.group === 'action') return '#db2777';
    return '#059669'; 
  },
  linkColor: '#cbd5e1',
  textColor: '#1e293b',
  nodeStrokeColor: '#1e293b',
  fontFamily: 'ui-sans-serif, system-ui, sans-serif',
  aiNodeColor: '#06b6d4', // Cyan-500
  humanNodeColor: '#f97316', // Orange-500
};
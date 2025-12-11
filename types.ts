import * as d3 from 'd3';

export interface GraphNode extends d3.SimulationNodeDatum {
  id: string;
  group?: string;
  val?: number; // influence size
  data?: any; // raw data from source
  // Computed for context
  neighbors?: string[];
  // Used for Tree strictness
  canonicalName?: string;
  
  // Persisted AI Explanation
  explanation?: SearchResult;

  // Study Mode / Provenance
  metadata?: {
    creator: 'ai' | 'human';
    timestamp?: number;
    sourceIndex?: [number, number]; // index in source text
  };

  // D3 simulation properties
  index?: number;
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  fx?: number | null;
  fy?: number | null;
}

export type LinkType = 'hierarchy' | 'dependency' | 'identity';

export interface GraphLink extends d3.SimulationLinkDatum<GraphNode> {
  source: string | GraphNode;
  target: string | GraphNode;
  value?: number;
  type?: LinkType; 
  label?: string; // Semantic predicate (e.g., "eats", "is a")
  index?: number;
  
  // Study Mode / Provenance
  metadata?: {
    creator: 'ai' | 'human';
  };
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

export enum FileType {
  JSON = 'json',
  YAML = 'yaml',
  TXT = 'txt',
}

export type LayoutType = 'force' | 'tree' | 'radial';

export interface SearchResult {
  text: string;
  sources?: {
    uri: string;
    title: string;
  }[];
  timestamp?: number;
}

export interface LiveConnectionState {
  isConnected: boolean;
  isSpeaking: boolean;
  isListening: boolean;
  error?: string;
}

export interface GraphTheme {
  backgroundColor: string;
  nodeColor: (node: GraphNode) => string;
  linkColor: string;
  textColor: string;
  nodeStrokeColor: string;
  fontFamily: string;
  // Study Mode Specifics
  aiNodeColor: string;
  humanNodeColor: string;
}

export interface ExampleGraph {
  name: string;
  category: string;
  format: 'json' | 'yaml';
  content: string;
  description: string;
}

export interface AlgorithmResult {
    path: string[];
    cost?: number;
}
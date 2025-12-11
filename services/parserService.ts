import { load } from 'js-yaml';
import { GraphData, GraphNode, GraphLink } from '../types';

export const parseFileContent = (content: string, type: 'json' | 'yaml'): GraphData => {
  let rawData: any;
  try {
    if (type === 'json') {
      rawData = JSON.parse(content);
    } else {
      rawData = load(content);
    }
  } catch (e) {
    console.error("Parsing error", e);
    throw new Error(`Invalid ${type.toUpperCase()} format.`);
  }

  // Detect Ascii Tree (basic heuristic: starts with Repository: or contains tree chars)
  if (typeof rawData === 'string') {
      // If it's just a string, it might be the TXT format
      return parseAsciiTree(content);
  }

  return convertToGraph(rawData);
};

export const parseAsciiTree = (content: string): GraphData => {
  const lines = content.split('\n').filter(l => l.trim().length > 0);
  const nodes: GraphNode[] = [];
  const links: GraphLink[] = [];
  
  // Track unique IDs to support D3 Tree Layout (which needs distinct nodes)
  // But also track "Canonical" names to link identical dependencies in Force Layout
  const idMap = new Map<string, boolean>();
  
  // Stack to track hierarchy: [ { id, depth, canonicalName } ]
  let stack: { id: string; depth: number; canonicalName: string }[] = [];
  let rootCount = 0;

  // Regex to parse: prefix + name + version + type
  // Example: "│   ├── actions/checkout (v4) [Type: action]"
  // Captures: 1=Indent/Prefix, 2=Name, 3=Version/Path, 4=Type
  const lineRegex = /^([│\s]*[├──└└──]*\s*)(.+?)\s*(?:\(([^)]+)\))?\s*(?:\[Type:\s*([^\]]+)\])?$/;
  // Repo regex: "Repository: name (path)"
  const repoRegex = /^Repository:\s*(.+?)\s*(?:\(([^)]+)\))?$/;
  
  // Helper to register node
  const registerNode = (id: string, group: string, data: any, canonicalName: string) => {
      nodes.push({ id, group, data, canonicalName });
      idMap.set(id, true);
  };

  lines.forEach((line, index) => {
     if (line.startsWith('---') || line.startsWith('Repository dependency tree')) return;

     const repoMatch = line.match(repoRegex);
     if (repoMatch) {
         // New Root
         const name = repoMatch[1].trim();
         const path = repoMatch[2] ? repoMatch[2].trim() : '';
         const id = `REPO:${name}`; // Unique ID
         
         registerNode(id, 'repository', { path }, name);
         stack = [{ id, depth: -1, canonicalName: name }]; // Reset stack for new tree
         rootCount++;
         return;
     }

     const match = line.match(lineRegex);
     if (match) {
         const prefix = match[1];
         const name = match[2].trim();
         const version = match[3] ? match[3].trim() : '';
         const type = match[4] ? match[4].trim().toLowerCase() : 'unknown';
         
         // Calculate depth based on prefix length
         // "├── " is 4 chars. "│   " is 4 chars.
         // We can estimate depth by length of prefix string.
         // A cleaner way for "tree" command output is counting "│   " or "    " blocks.
         // But provided format is specific.
         const cleanPrefix = prefix.replace(/[├──└└──]/g, ' ').replace(/\s/g, '.');
         const depth = (cleanPrefix.match(/\./g) || []).length / 4; 

         // Parent is the last item in stack with depth < current depth
         // Actually, strict tree logic: parent is stack[stack.length - 1] if we manage stack correctly.
         // We need to pop stack until we find the parent.
         
         // In standard `tree` output, strict nesting isn't always purely depth-based if multiline
         // But assuming standard indent:
         
         while (stack.length > 0 && stack[stack.length - 1].depth >= depth) {
             stack.pop();
         }

         const parent = stack.length > 0 ? stack[stack.length - 1] : null;
         
         // Unique ID based on path from root to ensure Tree layout works (no shared nodes)
         const uniqueId = parent ? `${parent.id} > ${name}` : name;
         const canonicalName = `${name}${version ? ` ${version}` : ''}`;
         
         registerNode(uniqueId, type, { version, name }, canonicalName);

         if (parent) {
             links.push({ 
                 source: parent.id, 
                 target: uniqueId, 
                 type: type === 'action' ? 'dependency' : 'hierarchy'
             });
         }

         stack.push({ id: uniqueId, depth, canonicalName });
     }
  });

  // Post-processing: Add "Identity Links" for Force Layout
  // Connect all nodes with the same canonicalName
  const byCanonical = new Map<string, string[]>();
  nodes.forEach(n => {
      if (n.canonicalName) {
          if (!byCanonical.has(n.canonicalName)) byCanonical.set(n.canonicalName, []);
          byCanonical.get(n.canonicalName)?.push(n.id);
      }
  });

  byCanonical.forEach((ids, name) => {
      if (ids.length > 1) {
          // Connect all to the first instance (Hub and Spoke style for identity)
          const hub = ids[0];
          for (let i = 1; i < ids.length; i++) {
              links.push({
                  source: hub,
                  target: ids[i],
                  type: 'identity', // Special invisible link for force layout clustering
                  value: 0.1 
              });
          }
      }
  });

  return { nodes, links };
};

// Heuristic to convert arbitrary object to nodes/links
const convertToGraph = (data: any): GraphData => {
  const nodes: GraphNode[] = [];
  const links: GraphLink[] = [];
  const nodeSet = new Set<string>();

  const addNode = (id: string, group: string = 'default', raw?: any) => {
    if (!nodeSet.has(id)) {
      // Preserve metadata if present in raw
      const node: GraphNode = { id, group, val: 5, data: raw };
      if (raw && raw.metadata) {
          node.metadata = raw.metadata;
      }
      nodes.push(node);
      nodeSet.add(id);
    }
  };

  const processObject = (obj: any, parentId: string | null = null) => {
    if (!obj) return;

    // 1. Explicit Nodes/Links format
    if (obj.nodes && Array.isArray(obj.nodes)) {
        // Strict Validation for Explicit Lists
        const explicitSeen = new Set<string>();
        obj.nodes.forEach((n: any) => {
            const id = n.id || n.name;
            if (!id) return;
            if (explicitSeen.has(id)) {
                throw new Error(`Duplicate Node ID found in input file: "${id}". Please ensure all node IDs are unique.`);
            }
            explicitSeen.add(id);
            addNode(id, n.group, n);
        });

        if (obj.links && Array.isArray(obj.links)) {
            obj.links.forEach((l: any) => {
                if (!l) return;
                // Validate existence? D3 handles missing nodes gracefully usually, but good to check.
                if (l.source && l.target) {
                    links.push({ 
                        source: l.source, 
                        target: l.target,
                        type: l.type || 'dependency',
                        value: l.value,
                        metadata: l.metadata, // Preserve metadata
                        label: l.label // Preserve label
                    });
                }
            });
        }
        return;
    }

    // 2. Tree/Recursive structures
    const id = obj.id || obj.name || (parentId ? `node-${Math.random().toString(36).substr(2, 5)}` : 'root');
    addNode(id, parentId ? 'child' : 'root', obj);

    if (parentId) {
      // Parent -> Child implies Hierarchy (Containment)
      links.push({ source: parentId, target: id, type: 'hierarchy' });
    }

    // Check common children keys
    const children = obj.children || obj.modules || obj.components;
    const dependencies = obj.dependencies || obj.deps || obj.uses;

    // Process Children (Hierarchy)
    if (Array.isArray(children)) {
      children.forEach((child: any) => {
        if (typeof child === 'string') {
          addNode(child, 'child');
          links.push({ source: id, target: child, type: 'hierarchy' });
        } else {
          processObject(child, id);
        }
      });
    } else if (typeof obj === 'object') {
         // Fallback: Check for nested objects that look like children
         Object.keys(obj).forEach(key => {
            const val = obj[key];
            if (key === 'children' || key === 'dependencies' || key === 'data' || key === 'id' || key === 'group') return;
            
            if (typeof val === 'object' && val !== null && !Array.isArray(val)) {
                // Nested object -> Hierarchy
                const keyNodeId = `${id}/${key}`; // Path-like ID
                addNode(keyNodeId, 'property', { name: key });
                links.push({ source: id, target: keyNodeId, type: 'hierarchy' });
                processObject(val, keyNodeId);
            }
        });
    }

    // Process Dependencies (Logical Links)
    if (Array.isArray(dependencies)) {
      dependencies.forEach((dep: any) => {
         const targetId = typeof dep === 'string' ? dep : (dep.id || dep.name);
         if (targetId) {
             addNode(targetId, 'dependency', typeof dep === 'object' ? dep : undefined);
             links.push({ source: id, target: targetId, type: 'dependency' });
         }
      });
    } else if (typeof dependencies === 'object' && dependencies !== null) {
        Object.keys(dependencies).forEach(depKey => {
            addNode(depKey, 'dependency');
            links.push({ source: id, target: depKey, type: 'dependency' });
        });
    }
  };

  processObject(data);

  // Fallback if empty
  if (nodes.length === 0) {
      return { nodes: [{ id: 'Empty', val: 10 }], links: [] };
  }

  return { nodes, links };
};
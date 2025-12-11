import { GraphData, GraphNode, GraphLink } from '../types';

export type AlgorithmType = 'bfs' | 'dfs' | 'dijkstra' | 'astar' | 'longest-path';

interface AdjacencyList {
    [key: string]: { target: string; weight: number }[];
}

// Helper to build adjacency list
const buildAdjacencyList = (data: GraphData, directed: boolean = true): AdjacencyList => {
    const adj: AdjacencyList = {};
    data.nodes.forEach(n => adj[n.id] = []);
    
    if (data.links) {
        data.links.forEach(l => {
            if (!l) return;
            // Handle D3's object conversion or original string ID
            const sourceId = typeof l.source === 'object' ? (l.source as GraphNode).id : l.source as string;
            const targetId = typeof l.target === 'object' ? (l.target as GraphNode).id : l.target as string;
            // Ensure l exists before accessing value
            const weight = l.value || 1;
    
            if (adj[sourceId]) adj[sourceId].push({ target: targetId, weight });
            
            // If undirected, add the reverse edge
            if (!directed) {
                if (adj[targetId]) adj[targetId].push({ target: sourceId, weight });
            }
        });
    }
    return adj;
};

// Reconstruct path from predecessors map
const reconstructPath = (prev: Map<string, string | null>, endId: string): string[] => {
    const path: string[] = [];
    let curr: string | null = endId;
    const visitedInPath = new Set<string>();

    while (curr) {
        if (visitedInPath.has(curr)) break; // Prevent infinite loops in cycle
        visitedInPath.add(curr);
        path.unshift(curr);
        curr = prev.get(curr) || null;
    }
    return path;
};

// Helper: Run BFS just to check connectivity (returns boolean)
const checkConnectivity = (data: GraphData, startId: string, endId: string, directed: boolean): boolean => {
    const path = bfsShortestPath(data, startId, endId, directed);
    return path.length > 0;
};

// DIAGNOSTIC TOOL
export const diagnosePathFailure = (data: GraphData, startId: string, endId: string, directed: boolean): string | null => {
    // 1. Check if nodes actally exist in data
    const startExists = data.nodes.some(n => n.id === startId);
    const endExists = data.nodes.some(n => n.id === endId);

    if (!startExists || !endExists) return "One or both selected nodes do not exist in the graph data.";
    
    // 2. If we were running in Directed mode, check if Undirected works
    if (directed) {
        const canReachUndirected = checkConnectivity(data, startId, endId, false);
        if (canReachUndirected) {
            return "Nodes are connected, but the direction of the arrows prevents flow. The path is 'upstream'. Try enabling 'Treat as Undirected'.";
        }
    }

    // 3. If undirected also fails, they are in separate clusters
    return "These nodes appear to be in completely separate, disconnected groups (islands). There is no link chain connecting them.";
};


// DFS: Depth-First Search
export const dfsPath = (data: GraphData, startId: string, endId: string, directed: boolean = true): string[] => {
    const adj = buildAdjacencyList(data, directed);
    const stack: { node: string; path: string[] }[] = [{ node: startId, path: [startId] }];
    const visited = new Set<string>();

    while (stack.length > 0) {
        const { node, path } = stack.pop()!;
        
        if (node === endId) return path;

        if (!visited.has(node)) {
            visited.add(node);
            
            const neighbors = adj[node] || [];
            // Reverse to process neighbors in natural order when popping from stack
            for (let i = neighbors.length - 1; i >= 0; i--) {
                const neighbor = neighbors[i].target;
                if (!visited.has(neighbor)) {
                    stack.push({ node: neighbor, path: [...path, neighbor] });
                }
            }
        }
    }
    return [];
};

// BFS: Shortest Path (Unweighted)
export const bfsShortestPath = (data: GraphData, startId: string, endId: string, directed: boolean = true): string[] => {
    const adj = buildAdjacencyList(data, directed); 
    const queue: string[] = [startId];
    const visited = new Set<string>([startId]);
    const prev = new Map<string, string | null>();
    prev.set(startId, null);

    while (queue.length > 0) {
        const curr = queue.shift()!;
        if (curr === endId) return reconstructPath(prev, endId);

        const neighbors = adj[curr] || [];
        for (const edge of neighbors) {
            if (!visited.has(edge.target)) {
                visited.add(edge.target);
                prev.set(edge.target, curr);
                queue.push(edge.target);
            }
        }
    }
    return [];
};

// Dijkstra: Shortest Path (Weighted)
export const dijkstraShortestPath = (data: GraphData, startId: string, endId: string, directed: boolean = true): string[] => {
    const adj = buildAdjacencyList(data, directed);
    const dist = new Map<string, number>();
    const prev = new Map<string, string | null>();
    const pq: { id: string; d: number }[] = []; // Simple Priority Queue array

    data.nodes.forEach(n => dist.set(n.id, Infinity));
    dist.set(startId, 0);
    pq.push({ id: startId, d: 0 });

    while (pq.length > 0) {
        // Sort to simulate min-priority queue
        pq.sort((a, b) => a.d - b.d);
        const { id: u, d } = pq.shift()!;

        if (d > (dist.get(u) || Infinity)) continue;
        if (u === endId) break; // Found target

        const neighbors = adj[u] || [];
        for (const edge of neighbors) {
            const v = edge.target;
            const weight = edge.weight;
            if ((dist.get(u)! + weight) < (dist.get(v) || Infinity)) {
                dist.set(v, dist.get(u)! + weight);
                prev.set(v, u);
                pq.push({ id: v, d: dist.get(v)! });
            }
        }
    }

    if (dist.get(endId) === Infinity) return [];
    return reconstructPath(prev, endId);
};

// A* Search (Informed Search)
export const astarShortestPath = (data: GraphData, startId: string, endId: string, directed: boolean = true): string[] => {
    const adj = buildAdjacencyList(data, directed);
    
    // Heuristic: Euclidean distance between nodes based on their D3 visual coordinates
    // This makes the algorithm "Spatial" - it prefers nodes physically closer to the target.
    const getNode = (id: string) => data.nodes.find(n => n.id === id);
    const targetNode = getNode(endId);

    const heuristic = (id: string): number => {
        if (!targetNode || !targetNode.x || !targetNode.y) return 0;
        const current = getNode(id);
        if (!current || !current.x || !current.y) return 0;
        
        const dx = targetNode.x - current.x;
        const dy = targetNode.y - current.y;
        return Math.sqrt(dx * dx + dy * dy); 
    };

    // Priority Queue stores: { id, fScore } (f = g + h)
    const openSet: { id: string; f: number }[] = [{ id: startId, f: heuristic(startId) }];
    
    const cameFrom = new Map<string, string | null>();
    const gScore = new Map<string, number>(); // Cost from start to node

    data.nodes.forEach(n => gScore.set(n.id, Infinity));
    gScore.set(startId, 0);

    while (openSet.length > 0) {
        // Sort by lowest fScore
        openSet.sort((a, b) => a.f - b.f);
        const current = openSet.shift()!;
        const u = current.id;

        if (u === endId) return reconstructPath(cameFrom, endId);

        const neighbors = adj[u] || [];
        for (const edge of neighbors) {
            const v = edge.target;
            const weight = edge.weight;
            
            // Tentative gScore
            const tentativeG = (gScore.get(u) || Infinity) + weight;

            if (tentativeG < (gScore.get(v) || Infinity)) {
                cameFrom.set(v, u);
                gScore.set(v, tentativeG);
                const f = tentativeG + heuristic(v);
                
                // Add to open set if not present (or update it, but simple push works with sort)
                if (!openSet.find(item => item.id === v)) {
                    openSet.push({ id: v, f });
                } else {
                    // Update existing
                    const item = openSet.find(i => i.id === v);
                    if (item) item.f = f;
                }
            }
        }
    }

    return [];
};

// Longest Path (Backtracking DFS)
// Finds the longest SIMPLE path (no repeated nodes) between two nodes.
// Works for cyclic graphs by keeping track of visited nodes in the current recursion stack.
export const findLongestPath = (data: GraphData, startId: string, endId: string): string[] => {
    const adj = buildAdjacencyList(data, true); // Typically longest path is relevant for directed flow
    let maxPath: string[] = [];
    
    // Safety break to prevent browser freezing on very complex graphs
    let iterations = 0;
    const MAX_ITERATIONS = 50000; 

    const dfs = (current: string, path: string[], visited: Set<string>) => {
        iterations++;
        if (iterations > MAX_ITERATIONS) return;

        if (current === endId) {
            if (path.length > maxPath.length) {
                maxPath = [...path];
            }
            return;
        }

        const neighbors = adj[current] || [];
        // Sort neighbors? No heuristic for longest path easily available without exhaustive search.
        
        for (const edge of neighbors) {
            if (!visited.has(edge.target)) {
                visited.add(edge.target);
                path.push(edge.target);
                
                dfs(edge.target, path, visited);
                
                // Backtrack
                path.pop();
                visited.delete(edge.target);
            }
        }
    };

    dfs(startId, [startId], new Set([startId]));
    return maxPath;
};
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

// Longest Path (DAG only) - Critical Path
export const findLongestPathDAG = (data: GraphData, startId: string, endId: string): string[] => {
    const adj = buildAdjacencyList(data, true);
    const memo = new Map<string, string[]>();
    const visiting = new Set<string>();

    const dfs = (curr: string): string[] => {
        if (curr === endId) return [curr];
        if (memo.has(curr)) return memo.get(curr)!;
        
        if (visiting.has(curr)) {
            throw new Error("Cycle detected! Longest path is undefined for cyclic graphs.");
        }
        
        visiting.add(curr);
        
        let maxPath: string[] = [];
        
        const neighbors = adj[curr] || [];
        for (const edge of neighbors) {
            try {
                const pathFromChild = dfs(edge.target);
                if (pathFromChild.length > 0 && pathFromChild.length > maxPath.length) {
                    maxPath = pathFromChild;
                }
            } catch (e) {
                throw e;
            }
        }
        
        visiting.delete(curr);
        
        const result = maxPath.length > 0 ? [curr, ...maxPath] : [];
        memo.set(curr, result);
        return result;
    };

    try {
        const path = dfs(startId);
        if (path.length > 0 && path[path.length - 1] === endId) {
            return path;
        }
        return [];
    } catch (e) {
        console.error(e);
        throw e;
    }
};
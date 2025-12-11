import { bfsShortestPath, dijkstraShortestPath, findLongestPathDAG } from './algorithmService';
import { GraphData } from '../types';

// Declare test runner globals to fix TypeScript errors
declare const describe: (name: string, fn: () => void) => void;
declare const test: (name: string, fn: () => void) => void;
declare const expect: (actual: any) => {
    toBe: (expected: any) => void;
    toEqual: (expected: any) => void;
    toBeGreaterThan: (expected: number) => void;
    toThrow: (expected?: RegExp | Error) => void;
};

// Mock Data Construction
const createGraph = (): GraphData => ({
    nodes: [
        { id: 'A', group: 'test' },
        { id: 'B', group: 'test' },
        { id: 'C', group: 'test' },
        { id: 'D', group: 'test' }
    ],
    links: [
        { source: 'A', target: 'B', value: 1 },
        { source: 'B', target: 'C', value: 1 },
        { source: 'A', target: 'D', value: 5 }, // Expensive path
        { source: 'D', target: 'C', value: 1 }  // Total cost 6
    ]
});

// Mock Data for Undirected Test
const createTreeGraph = (): GraphData => ({
    nodes: [
        { id: 'Root', group: 'test' },
        { id: 'Child', group: 'test' }
    ],
    links: [
        { source: 'Root', target: 'Child', value: 1 }
    ]
});

describe('Graph Algorithms', () => {

    describe('BFS', () => {
        test('Should find shortest path by steps', () => {
            const data = createGraph();
            // Path: A -> B -> C (2 steps) vs A -> D -> C (2 steps). Order depends on array, but both valid length.
            const path = bfsShortestPath(data, 'A', 'C');
            expect(path.length).toBeGreaterThan(0);
            expect(path[0]).toBe('A');
            expect(path[path.length - 1]).toBe('C');
        });

        test('Should handle undirected traversal (Upstream)', () => {
            const data = createTreeGraph();
            // Directed: Child -> Root is impossible
            const pathDirected = bfsShortestPath(data, 'Child', 'Root', true);
            expect(pathDirected.length).toBe(0);

            // Undirected: Child -> Root is possible
            const pathUndirected = bfsShortestPath(data, 'Child', 'Root', false);
            expect(pathUndirected).toEqual(['Child', 'Root']);
        });
    });

    describe('Dijkstra', () => {
        test('Should find lowest cost path', () => {
            const data = createGraph();
            // Path 1: A -> B -> C (Cost 1+1 = 2)
            // Path 2: A -> D -> C (Cost 5+1 = 6)
            // Dijkstra should pick A -> B -> C
            const path = dijkstraShortestPath(data, 'A', 'C');
            expect(path).toEqual(['A', 'B', 'C']);
        });
    });

    describe('Longest Path (DAG)', () => {
        test('Should find critical path', () => {
            const data = createGraph();
            // Longest path: A -> D -> C (Steps are equal to A->B->C but if weights ignored, steps are same)
            // Let's make it clearer
            const dagData: GraphData = {
                nodes: [{id:'1'}, {id:'2'}, {id:'3'}, {id:'4'}],
                links: [
                    { source: '1', target: '2' },
                    { source: '2', target: '4' },
                    { source: '1', target: '3' },
                    { source: '3', target: '2' } // 1->3->2->4 is longer than 1->2->4
                ]
            } as any;

            const path = findLongestPathDAG(dagData, '1', '4');
            expect(path).toEqual(['1', '3', '2', '4']);
        });

        test('Should throw error on cycle', () => {
             const cyclicData: GraphData = {
                nodes: [{id:'1'}, {id:'2'}],
                links: [
                    { source: '1', target: '2' },
                    { source: '2', target: '1' }
                ]
            } as any;
            
            expect(() => {
                findLongestPathDAG(cyclicData, '1', '2');
            }).toThrow(/Cycle detected/);
        });
    });
});
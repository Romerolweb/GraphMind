import { ExampleGraph } from '../types';

export const EXAMPLE_GRAPHS: ExampleGraph[] = [
  {
    name: "GitHub Actions CI/CD",
    category: "DevOps",
    format: "yaml",
    description: "A hybrid graph showing file structure (hierarchy) and job dependencies (logic).",
    content: `# GitHub Actions Workflow & Dependencies
# Hybrid Graph Demo:
# - Solid Lines: Folder/File Containment (Hierarchy)
# - Dashed Lines: Logic/Dependencies (e.g., 'needs: [build]')

id: "project-root"
group: "root"
children:
  - id: ".github/workflows"
    group: "folder"
    children:
      - id: "ci-pipeline.yml"
        group: "file"
        children:
          # Jobs within the file
          - id: "job: lint"
            group: "job"
            status: "success"
            runs_on: "ubuntu-latest"
            
          - id: "job: test"
            group: "job"
            runs_on: "ubuntu-latest"
            dependencies: 
              - "job: lint" # Dependency Link

          - id: "job: build"
            group: "job"
            runs_on: "ubuntu-latest"
            dependencies:
              - "job: test" # Dependency Link
            children:
              # Steps inside the job
              - id: "step: checkout"
                group: "step"
                uses: "actions/checkout@v3"
                dependencies:
                   - "action: actions/checkout" # Remote Ref

              - id: "step: setup-node"
                group: "step"
                uses: "actions/setup-node@v3"
                dependencies:
                   - "action: actions/setup-node"

              - id: "step: npm-install"
                group: "step"
                run: "npm ci"
              
              - id: "step: npm-build"
                group: "step"
                run: "npm run build"
                dependencies:
                   - "step: npm-install"

          - id: "job: deploy"
            group: "job"
            runs_on: "ubuntu-latest"
            environment: "production"
            dependencies:
              - "job: build"

  # External/Remote Dependencies identified separately
  - id: "External Actions"
    group: "cloud"
    children:
      - id: "action: actions/checkout"
        group: "remote-lib"
        url: "github.com/actions/checkout"
      - id: "action: actions/setup-node"
        group: "remote-lib"
        url: "github.com/actions/setup-node"
`
  },
  {
    name: "Bakers Fresh Delivery",
    category: "Logistics",
    format: "json",
    description: "Manual delivery route optimization graph (Nodes A-S) with specific weights.",
    content: JSON.stringify({
      nodes: Array.from({ length: 19 }, (_, i) => ({ 
        id: String.fromCharCode(65 + i), // A, B, C...
        group: "location" 
      })),
      links: [
        { source: 'A', target: 'B', value: 5 },
        { source: 'A', target: 'C', value: 2 },
        { source: 'B', target: 'A', value: 5 },
        { source: 'B', target: 'D', value: 1 },
        { source: 'B', target: 'E', value: 3 },
        { source: 'C', target: 'A', value: 2 },
        { source: 'C', target: 'F', value: 4 },
        { source: 'D', target: 'B', value: 1 },
        { source: 'D', target: 'G', value: 6 },
        { source: 'E', target: 'B', value: 3 },
        { source: 'E', target: 'H', value: 2 },
        { source: 'F', target: 'C', value: 4 },
        { source: 'F', target: 'I', value: 7 },
        { source: 'G', target: 'D', value: 6 },
        { source: 'G', target: 'J', value: 3 },
        { source: 'H', target: 'E', value: 2 },
        { source: 'H', target: 'K', value: 8 },
        { source: 'H', target: 'C', value: 5 },
        { source: 'H', target: 'D', value: 10 },
        { source: 'I', target: 'F', value: 7 },
        { source: 'I', target: 'L', value: 4 },
        { source: 'J', target: 'G', value: 3 },
        { source: 'J', target: 'M', value: 5 },
        { source: 'K', target: 'H', value: 8 },
        { source: 'L', target: 'I', value: 4 },
        { source: 'M', target: 'J', value: 5 },
        // Simple links for N-S to J to ensure connectivity as per graph logic
        { source: 'N', target: 'J', value: 5 },
        { source: 'O', target: 'J', value: 5 },
        { source: 'P', target: 'J', value: 5 },
        { source: 'Q', target: 'J', value: 5 },
        { source: 'R', target: 'J', value: 5 },
        { source: 'S', target: 'J', value: 5 }
      ]
    }, null, 2)
  },
  {
    name: "Software Architecture",
    category: "Engineering",
    format: "json",
    description: "A typical microservices dependency graph.",
    content: JSON.stringify({
      "nodes": [
        { "id": "Client App", "group": "frontend", "tech": "React" },
        { "id": "API Gateway", "group": "gateway", "tech": "Nginx" },
        { "id": "Auth Service", "group": "service", "tech": "Go" },
        { "id": "User Service", "group": "service", "tech": "Node.js" },
        { "id": "Payment Service", "group": "service", "tech": "Python" },
        { "id": "Postgres Primary", "group": "db", "tech": "PostgreSQL" },
        { "id": "Redis Cache", "group": "cache", "tech": "Redis" }
      ],
      "links": [
        { "source": "Client App", "target": "API Gateway" },
        { "source": "API Gateway", "target": "Auth Service" },
        { "source": "API Gateway", "target": "User Service" },
        { "source": "API Gateway", "target": "Payment Service" },
        { "source": "Auth Service", "target": "Postgres Primary" },
        { "source": "User Service", "target": "Postgres Primary" },
        { "source": "User Service", "target": "Redis Cache" },
        { "source": "Payment Service", "target": "Postgres Primary" }
      ]
    }, null, 2)
  },
  {
    name: "Source Tree (Filesystem)",
    category: "Engineering",
    format: "yaml",
    description: "Hierarchical structure of a project source folder.",
    content: `# Source Code Directory Structure
# Represents containment: Parent -> Child
# Visualized with arrows pointing to the child/content

id: "src"
group: "root"
type: "folder"
children:
  - id: "components"
    group: "folder"
    children:
      - id: "Button.tsx"
        group: "component"
        lines_of_code: 120
      - id: "Header.tsx"
        group: "component"
        lines_of_code: 85
      - id: "Sidebar.tsx"
        group: "component"
        lines_of_code: 200
  - id: "hooks"
    group: "folder"
    children:
      - id: "useAuth.ts"
        group: "hook"
      - id: "useTheme.ts"
        group: "hook"
  - id: "utils"
    group: "folder"
    children:
      - id: "api.ts"
        group: "utility"
      - id: "formatters.ts"
        group: "utility"`
  },
  {
    name: "Biology: Cell Structure",
    category: "Science",
    format: "yaml",
    description: "Hierarchical structure of an animal cell.",
    content: `id: Animal Cell
group: root
children:
  - id: Nucleus
    group: organelle
    children:
      - id: Nucleolus
      - id: Chromatin
  - id: Cytoplasm
    group: fluid
    children:
      - id: Mitochondria
        group: organelle
        function: "Energy production"
      - id: Ribosomes
        group: organelle
        function: "Protein synthesis"
  - id: Cell Membrane
    group: boundary`
  },
  {
    name: "Church Annual Plan",
    category: "Project Management",
    format: "yaml",
    description: "Complex project DAG for a local church annual schedule, showing committees and events.",
    content: `# Church Annual Plan
# Critical Path: Planning -> Budget -> Major Events -> End of Year

id: "Annual Strategy"
group: "milestone"
start_date: "Jan 15"
children:
  - id: "Budget Approval"
    group: "milestone"
    deadline: "Feb 1"
    children:
      # Youth Committee
      - id: "Youth Ministry"
        group: "committee"
        children:
          - id: "Youth Camp"
            group: "event"
            date: "April"
            dependencies: ["Budget Approval"]
          - id: "Youth Band"
            group: "ongoing"

      # Social Work
      - id: "Social Action"
        group: "committee"
        children:
          - id: "Winter Food Drive"
            group: "event"
            date: "June"
            dependencies: ["Budget Approval"]
          - id: "Community Shelter"
            group: "ongoing"

      # Women's Ministry
      - id: "Women's Ministry"
        group: "committee"
        children:
          - id: "Spring High Tea"
            group: "event"
            date: "Sept"

      # Men's Ministry
      - id: "Men's Group"
        group: "committee"
        children:
          - id: "Men's BBQ"
            group: "event"
            date: "Nov"

  # Converging Event
  - id: "End of Year Gala"
    group: "milestone"
    date: "Dec 31"
    dependencies:
      - "Youth Camp"
      - "Winter Food Drive"
      - "Spring High Tea"
      - "Men's BBQ"
`
  },
  {
    name: "Product Launch",
    category: "Project Management",
    format: "json",
    description: "Simple linear project flow.",
    content: JSON.stringify({
      nodes: [
        { id: "Ideation", group: "phase" },
        { id: "Market Research", group: "phase" },
        { id: "Prototyping", group: "phase" },
        { id: "Development", group: "phase" },
        { id: "Testing", group: "phase" },
        { id: "Launch", group: "milestone" }
      ],
      links: [
        { source: "Ideation", target: "Market Research" },
        { source: "Market Research", target: "Prototyping" },
        { source: "Prototyping", target: "Development" },
        { source: "Development", target: "Testing" },
        { source: "Testing", target: "Launch" }
      ]
    }, null, 2)
  },
  {
    name: "Brisbane Logistics",
    category: "Logistics",
    format: "json",
    description: "Weighted graph representing distances (km) between locations in South East Queensland.",
    content: JSON.stringify({
      nodes: [
        { id: "Brisbane CBD", group: "hub" },
        { id: "Brisbane Airport", group: "hub" },
        { id: "Gold Coast", group: "city" },
        { id: "Sunshine Coast", group: "city" },
        { id: "Ipswich", group: "city" },
        { id: "Logan", group: "suburb" },
        { id: "North Lakes", group: "suburb" }
      ],
      links: [
        { source: "Brisbane CBD", target: "Brisbane Airport", value: 15 },
        { source: "Brisbane CBD", target: "Gold Coast", value: 78 },
        { source: "Brisbane CBD", target: "Sunshine Coast", value: 105 },
        { source: "Brisbane CBD", target: "Ipswich", value: 43 },
        { source: "Brisbane CBD", target: "Logan", value: 25 },
        { source: "Brisbane CBD", target: "North Lakes", value: 28 },
        { source: "Brisbane Airport", target: "Sunshine Coast", value: 95 },
        { source: "Brisbane Airport", target: "Gold Coast", value: 85 },
        { source: "Logan", target: "Gold Coast", value: 55 },
        { source: "North Lakes", target: "Sunshine Coast", value: 80 },
        { source: "Ipswich", target: "Logan", value: 35 }
      ]
    }, null, 2)
  }
];
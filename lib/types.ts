export type NodeType = "entry" | "service" | "middleware" | "util" | "model" | "component"

export interface GraphNode {
  id: string
  label: string
  type: NodeType
  x: number
  y: number
  highlighted: boolean
  description: string
  role: string
  snippet: string
}

export interface GraphEdge {
  from: string
  to: string
  highlighted: boolean
  label?: string
}

export interface ExplanationStep {
  step: number
  title: string
  file: string
  description: string
}

export interface QueryResult {
  query: string
  nodes: GraphNode[]
  edges: GraphEdge[]
  explanation: ExplanationStep[]
}

export interface ConnectedRepo {
  owner: string
  name: string
  fullName: string
  branch: string
  description?: string
  stars?: number
  language?: string
}

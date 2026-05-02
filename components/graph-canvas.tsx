"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import { ZoomIn, ZoomOut, Maximize2, RefreshCw } from "lucide-react"
import { cn } from "@/lib/utils"
import type { GraphNode, GraphEdge, QueryResult } from "@/lib/types"

const NODE_TYPE_COLORS: Record<string, { bg: string; border: string; dot: string }> = {
  component: { bg: "#1e293b", border: "#3b82f6", dot: "#3b82f6" },
  service:   { bg: "#1a2a1a", border: "#22c55e", dot: "#22c55e" },
  middleware: { bg: "#2a1f1a", border: "#f97316", dot: "#f97316" },
  util:      { bg: "#1e1e2e", border: "#a855f7", dot: "#a855f7" },
  model:     { bg: "#1a2232", border: "#06b6d4", dot: "#06b6d4" },
  entry:     { bg: "#2a1a2e", border: "#ec4899", dot: "#ec4899" },
}

const NODE_TYPE_LABELS: Record<string, string> = {
  component: "Component",
  service: "Service",
  middleware: "Middleware",
  util: "Hook",
  model: "Model",
  entry: "Entry",
}

interface GraphCanvasProps {
  result: QueryResult | null
  selectedNode: GraphNode | null
  onSelectNode: (node: GraphNode | null) => void
  isLoading: boolean
  error?: string | null
}

export function GraphCanvas({ result, selectedNode, onSelectNode, isLoading, error }: GraphCanvasProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [scale, setScale] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const [hoveredNode, setHoveredNode] = useState<string | null>(null)
  const [animated, setAnimated] = useState(false)

  useEffect(() => {
    if (result) {
      setAnimated(false)
      const t = setTimeout(() => setAnimated(true), 50)
      return () => clearTimeout(t)
    }
  }, [result])

  const handleWheel = useCallback((e: WheelEvent) => {
    e.preventDefault()
    setScale((s) => Math.min(2.5, Math.max(0.4, s - e.deltaY * 0.001)))
  }, [])

  useEffect(() => {
    const el = svgRef.current
    if (!el) return
    el.addEventListener("wheel", handleWheel, { passive: false })
    return () => el.removeEventListener("wheel", handleWheel)
  }, [handleWheel])

  const onMouseDown = (e: React.MouseEvent) => {
    if ((e.target as SVGElement).closest(".graph-node")) return
    setIsDragging(true)
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y })
  }

  const onMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return
    setOffset({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y })
  }

  const onMouseUp = () => setIsDragging(false)

  const resetView = () => {
    setScale(1)
    setOffset({ x: 0, y: 0 })
  }

  const NODE_W = 148
  const NODE_H = 52

  const getEdgePath = (edge: GraphEdge, nodes: GraphNode[]) => {
    const from = nodes.find((n) => n.id === edge.from)
    const to = nodes.find((n) => n.id === edge.to)
    if (!from || !to) return null
    const x1 = from.x + NODE_W / 2
    const y1 = from.y + NODE_H / 2
    const x2 = to.x + NODE_W / 2
    const y2 = to.y + NODE_H / 2
    const cx = (x1 + x2) / 2
    const cy = (y1 + y2) / 2 - 30
    return { x1, y1, x2, y2, cx, cy }
  }

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-4 bg-background">
        <div className="relative">
          <div className="w-16 h-16 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          </div>
        </div>
        <div className="text-center">
          <p className="text-sm text-foreground font-medium">Analyzing codebase...</p>
          <p className="text-xs text-muted-foreground mt-1">Mapping feature flow across files</p>
        </div>
        {/* Loading skeleton nodes */}
        <div className="flex gap-6 mt-4 opacity-30">
          {[1,2,3].map(i => (
            <div key={i} className="w-32 h-12 rounded-lg bg-muted animate-pulse" style={{ animationDelay: `${i * 100}ms` }} />
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 bg-background select-none">
        <div className="w-20 h-20 rounded-2xl bg-destructive/10 border border-destructive/20 flex items-center justify-center">
          <svg viewBox="0 0 24 24" className="w-8 h-8 text-destructive/60" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
          </svg>
        </div>
        <div className="text-center max-w-sm px-4">
          <p className="text-sm font-medium text-foreground">Analysis failed</p>
          <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{error}</p>
        </div>
      </div>
    )
  }

  if (!result) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 bg-background select-none">
        <div className="w-20 h-20 rounded-2xl bg-secondary/50 border border-border flex items-center justify-center">
          <svg viewBox="0 0 80 80" className="w-12 h-12 text-muted-foreground/30" fill="none">
            <circle cx="20" cy="20" r="8" stroke="currentColor" strokeWidth="1.5"/>
            <circle cx="60" cy="20" r="8" stroke="currentColor" strokeWidth="1.5"/>
            <circle cx="40" cy="55" r="8" stroke="currentColor" strokeWidth="1.5"/>
            <line x1="28" y1="20" x2="52" y2="20" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 2"/>
            <line x1="25" y1="26" x2="35" y2="48" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 2"/>
            <line x1="55" y1="26" x2="47" y2="48" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 2"/>
          </svg>
        </div>
        <div className="text-center">
          <p className="text-sm font-medium text-muted-foreground text-balance">No query yet</p>
          <p className="text-xs text-muted-foreground/60 mt-1 text-balance max-w-48">
            Ask a question in the sidebar to visualize your feature flow
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 relative overflow-hidden bg-background">
      {/* Grid background */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        style={{ opacity: 0.04 }}
      >
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="1"/>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
      </svg>

      {/* Main SVG canvas */}
      <svg
        ref={svgRef}
        className={cn("absolute inset-0 w-full h-full", isDragging ? "cursor-grabbing" : "cursor-grab")}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
      >
        <defs>
          <marker id="arrow-default" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
            <path d="M0,0 L0,6 L8,3 z" fill="#374151" />
          </marker>
          <marker id="arrow-active" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
            <path d="M0,0 L0,6 L8,3 z" fill="#3b82f6" />
          </marker>
          <filter id="glow">
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge>
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
          <filter id="node-shadow">
            <feDropShadow dx="0" dy="2" stdDeviation="4" floodColor="rgba(0,0,0,0.4)" floodOpacity="1"/>
          </filter>
        </defs>

        <g transform={`translate(${offset.x + 60}, ${offset.y + 60}) scale(${scale})`}>
          {/* Edges */}
          {result.edges.map((edge, i) => {
            const path = getEdgePath(edge, result.nodes)
            if (!path) return null
            const { x1, y1, x2, y2, cx, cy } = path
            return (
              <g key={`edge-${i}`}>
                <path
                  d={`M${x1},${y1} Q${cx},${cy} ${x2},${y2}`}
                  stroke={edge.highlighted ? "#3b82f6" : "#2d3748"}
                  strokeWidth={edge.highlighted ? 1.5 : 1}
                  fill="none"
                  strokeDasharray={edge.highlighted ? "none" : "6 3"}
                  markerEnd={edge.highlighted ? "url(#arrow-active)" : "url(#arrow-default)"}
                  filter={edge.highlighted ? "url(#glow)" : undefined}
                  style={{
                    opacity: animated ? 1 : 0,
                    transition: `opacity 0.4s ease ${i * 80}ms`,
                  }}
                />
                {edge.label && (
                  <text
                    x={cx}
                    y={cy - 6}
                    textAnchor="middle"
                    fontSize="9"
                    fill={edge.highlighted ? "#60a5fa" : "#4b5563"}
                    style={{
                      opacity: animated ? 1 : 0,
                      transition: `opacity 0.4s ease ${i * 80 + 200}ms`,
                    }}
                  >
                    {edge.label}
                  </text>
                )}
              </g>
            )
          })}

          {/* Nodes */}
          {result.nodes.map((node, i) => {
            const colors = NODE_TYPE_COLORS[node.type] || NODE_TYPE_COLORS.service
            const isSelected = selectedNode?.id === node.id
            const isHovered = hoveredNode === node.id
            return (
              <g
                key={node.id}
                className="graph-node"
                transform={`translate(${node.x}, ${node.y})`}
                style={{
                  opacity: animated ? 1 : 0,
                  transform: animated
                    ? `translate(${node.x}px, ${node.y}px)`
                    : `translate(${node.x}px, ${node.y + 20}px)`,
                  transition: `opacity 0.35s ease ${i * 60}ms, transform 0.35s cubic-bezier(0.34,1.56,0.64,1) ${i * 60}ms`,
                  cursor: "pointer",
                }}
                onClick={() => onSelectNode(isSelected ? null : node)}
                onMouseEnter={() => setHoveredNode(node.id)}
                onMouseLeave={() => setHoveredNode(null)}
                filter={isSelected ? "url(#glow)" : undefined}
              >
                {/* Selection ring */}
                {isSelected && (
                  <rect
                    x={-3} y={-3}
                    width={NODE_W + 6} height={NODE_H + 6}
                    rx={10}
                    fill="none"
                    stroke={colors.border}
                    strokeWidth={1.5}
                    opacity={0.5}
                  />
                )}
                {/* Node body */}
                <rect
                  x={0} y={0}
                  width={NODE_W} height={NODE_H}
                  rx={8}
                  fill={colors.bg}
                  stroke={isSelected || isHovered ? colors.border : node.highlighted ? colors.border : "#2d3748"}
                  strokeWidth={isSelected ? 2 : isHovered ? 1.5 : node.highlighted ? 1.5 : 1}
                  style={{ transition: "stroke 0.15s, stroke-width 0.15s" }}
                />
                {/* Left accent bar */}
                <rect
                  x={0} y={0}
                  width={3} height={NODE_H}
                  rx={8}
                  fill={node.highlighted ? colors.border : "#2d3748"}
                  style={{ transition: "fill 0.2s" }}
                />
                {/* Type badge */}
                <rect x={10} y={8} width={52} height={14} rx={3} fill={`${colors.border}20`} />
                <text x={36} y={18.5} textAnchor="middle" fontSize="8.5" fill={colors.dot} fontFamily="monospace" fontWeight="500">
                  {NODE_TYPE_LABELS[node.type] || node.type}
                </text>
                {/* Label */}
                <text x={10} y={38} fontSize="11" fill="#e2e8f0" fontFamily="monospace" fontWeight="500">
                  {node.label.length > 18 ? node.label.slice(0, 17) + "…" : node.label}
                </text>
                {/* Dot indicator */}
                <circle
                  cx={NODE_W - 12}
                  cy={NODE_H / 2}
                  r={3.5}
                  fill={node.highlighted ? colors.dot : "#374151"}
                />
              </g>
            )
          })}
        </g>
      </svg>

      {/* Controls */}
      <div className="absolute bottom-4 right-4 flex flex-col gap-1.5">
        {[
          { icon: ZoomIn, action: () => setScale((s) => Math.min(2.5, s + 0.15)), label: "Zoom in" },
          { icon: ZoomOut, action: () => setScale((s) => Math.max(0.4, s - 0.15)), label: "Zoom out" },
          { icon: Maximize2, action: resetView, label: "Reset view" },
        ].map(({ icon: Icon, action, label }) => (
          <button
            key={label}
            onClick={action}
            aria-label={label}
            className="w-8 h-8 flex items-center justify-center rounded-md bg-secondary border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors duration-150 shadow-sm"
          >
            <Icon className="w-3.5 h-3.5" />
          </button>
        ))}
      </div>

      {/* Scale indicator */}
      <div className="absolute bottom-4 left-4 flex items-center gap-2">
        <span className="text-[10px] text-muted-foreground/60 font-mono">{Math.round(scale * 100)}%</span>
      </div>

      {/* Legend */}
      <div className="absolute top-4 right-4 flex flex-col gap-1 bg-card/80 backdrop-blur-sm border border-border rounded-lg px-3 py-2.5 shadow-sm">
        <p className="text-[9px] text-muted-foreground uppercase tracking-wider font-medium mb-1">Legend</p>
        {Object.entries(NODE_TYPE_COLORS).map(([type, colors]) => (
          <div key={type} className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: colors.dot }} />
            <span className="text-[10px] text-muted-foreground capitalize">{NODE_TYPE_LABELS[type]}</span>
          </div>
        ))}
        <div className="flex items-center gap-2 mt-1 pt-1 border-t border-border">
          <div className="w-4 h-px bg-primary/70" />
          <span className="text-[10px] text-muted-foreground">Flow path</span>
        </div>
      </div>

      {/* Query badge */}
      {result && (
        <div className="absolute top-4 left-4 flex items-center gap-2 bg-card/80 backdrop-blur-sm border border-border rounded-full px-3 py-1.5 shadow-sm">
          <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
          <span className="text-xs text-foreground font-medium truncate max-w-64">{result.query}</span>
        </div>
      )}
    </div>
  )
}

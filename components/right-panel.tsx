"use client"

import { useState } from "react"
import { FileCode2, BookOpen, ChevronRight, Hash, Layers, X } from "lucide-react"
import { cn } from "@/lib/utils"
import type { GraphNode, QueryResult } from "@/lib/mock-data"

type Tab = "explanation" | "file"

interface RightPanelProps {
  result: QueryResult | null
  selectedNode: GraphNode | null
  onClearNode: () => void
}

export function RightPanel({ result, selectedNode, onClearNode }: RightPanelProps) {
  const [activeTab, setActiveTab] = useState<Tab>("explanation")

  const tabs: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: "explanation", label: "Explanation", icon: BookOpen },
    { id: "file", label: "File Details", icon: FileCode2 },
  ]

  return (
    <aside className="w-80 shrink-0 flex flex-col border-l border-border bg-sidebar h-full overflow-hidden">
      {/* Tabs */}
      <div className="flex border-b border-border shrink-0">
        {tabs.map((tab) => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex-1 flex items-center justify-center gap-1.5 py-3 text-xs font-medium transition-all duration-150",
                activeTab === tab.id
                  ? "text-foreground border-b-2 border-primary -mb-px"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {activeTab === "explanation" ? (
          <ExplanationTab result={result} />
        ) : (
          <FileDetailsTab node={selectedNode} result={result} onClearNode={onClearNode} />
        )}
      </div>
    </aside>
  )
}

function ExplanationTab({ result }: { result: QueryResult | null }) {
  if (!result) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 px-6 py-10">
        <div className="w-12 h-12 rounded-xl bg-secondary/50 border border-border flex items-center justify-center">
          <BookOpen className="w-5 h-5 text-muted-foreground/40" />
        </div>
        <div className="text-center">
          <p className="text-sm font-medium text-muted-foreground">No explanation yet</p>
          <p className="text-xs text-muted-foreground/60 mt-1 leading-relaxed text-balance">
            Submit a query to see a step-by-step feature walkthrough
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 flex flex-col gap-4">
      {/* Summary header */}
      <div className="rounded-lg bg-primary/5 border border-primary/15 px-4 py-3">
        <div className="flex items-center gap-1.5 mb-1.5">
          <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
          <span className="text-[10px] text-primary font-medium uppercase tracking-wider">AI Analysis</span>
        </div>
        <p className="text-xs text-foreground leading-relaxed">
          Found <span className="text-primary font-medium">{result.nodes.length} files</span> involved in this feature,
          with <span className="text-primary font-medium">{result.nodes.filter(n => n.highlighted).length} key files</span> in the main flow path.
        </p>
      </div>

      {/* Steps */}
      <div>
        <div className="flex items-center gap-1.5 mb-3">
          <Layers className="w-3.5 h-3.5 text-muted-foreground" />
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Flow</span>
        </div>
        <div className="flex flex-col gap-1">
          {result.explanation.map((step, i) => (
            <StepCard key={step.step} step={step} isLast={i === result.explanation.length - 1} />
          ))}
        </div>
      </div>

      {/* Files overview */}
      <div>
        <div className="flex items-center gap-1.5 mb-3">
          <Hash className="w-3.5 h-3.5 text-muted-foreground" />
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">All files</span>
          <span className="ml-auto text-[10px] text-muted-foreground bg-muted rounded-full px-2 py-0.5">
            {result.nodes.length}
          </span>
        </div>
        <div className="flex flex-col gap-1">
          {result.nodes.map((node) => (
            <div
              key={node.id}
              className="flex items-center gap-2 px-3 py-2 rounded-md bg-secondary/30 border border-border/50"
            >
              <div
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: node.highlighted ? "#3b82f6" : "#4b5563" }}
              />
              <span className="text-xs font-mono text-foreground truncate">{node.label}</span>
              <span className="ml-auto text-[10px] text-muted-foreground/60 capitalize shrink-0">{node.type}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function StepCard({ step, isLast }: { step: { step: number; title: string; file: string; description: string }; isLast: boolean }) {
  const [open, setOpen] = useState(false)

  return (
    <div className="relative">
      {/* Connector line */}
      {!isLast && (
        <div className="absolute left-[19px] top-8 w-px h-full bg-border z-0" />
      )}
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          "relative z-10 w-full flex items-start gap-3 px-3 py-2.5 rounded-lg text-left transition-all duration-150",
          open ? "bg-secondary border border-border" : "hover:bg-secondary/50"
        )}
      >
        <div className={cn(
          "w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5 transition-colors duration-150",
          open ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
        )}>
          {step.step}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-foreground leading-snug">{step.title}</p>
          <p className="text-[10px] text-muted-foreground font-mono mt-0.5">{step.file}</p>
          {open && (
            <p className="text-xs text-muted-foreground mt-2 leading-relaxed">{step.description}</p>
          )}
        </div>
        <ChevronRight className={cn("w-3.5 h-3.5 text-muted-foreground shrink-0 mt-1 transition-transform duration-150", open && "rotate-90")} />
      </button>
    </div>
  )
}

function FileDetailsTab({ node, result, onClearNode }: { node: GraphNode | null; result: QueryResult | null; onClearNode: () => void }) {
  if (!node) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 px-6 py-10">
        <div className="w-12 h-12 rounded-xl bg-secondary/50 border border-border flex items-center justify-center">
          <FileCode2 className="w-5 h-5 text-muted-foreground/40" />
        </div>
        <div className="text-center">
          <p className="text-sm font-medium text-muted-foreground">No file selected</p>
          <p className="text-xs text-muted-foreground/60 mt-1 leading-relaxed text-balance">
            Click on any node in the graph to inspect its details and code
          </p>
        </div>
        {result && (
          <div className="mt-2 flex flex-col gap-1 w-full">
            <p className="text-[10px] text-muted-foreground/60 uppercase tracking-wider font-medium text-center mb-1">Quick select</p>
            {result.nodes.slice(0, 3).map((n) => (
              <div key={n.id} className="flex items-center gap-2 px-3 py-2 rounded-md bg-secondary/30 border border-border/50 text-xs text-muted-foreground font-mono">
                <div className="w-1.5 h-1.5 rounded-full bg-primary/60 shrink-0" />
                {n.label}
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="p-4 flex flex-col gap-4">
      {/* File header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <FileCode2 className="w-4 h-4 text-primary" />
            <span className="text-sm font-semibold font-mono text-foreground">{node.label}</span>
          </div>
          <span className="text-[10px] text-muted-foreground capitalize bg-muted rounded-full px-2 py-0.5 font-medium">
            {node.type}
          </span>
        </div>
        <button
          onClick={onClearNode}
          className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors duration-150 shrink-0"
          aria-label="Deselect file"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* What it does */}
      <Section title="What it does">
        <p className="text-xs text-muted-foreground leading-relaxed">{node.description}</p>
      </Section>

      {/* Why it matters */}
      <Section title="Why it matters">
        <p className="text-xs text-muted-foreground leading-relaxed">{node.role}</p>
      </Section>

      {/* Highlighted indicator */}
      {node.highlighted && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-primary/5 border border-primary/20">
          <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse shrink-0" />
          <span className="text-xs text-primary">Part of the main feature flow path</span>
        </div>
      )}

      {/* Code snippet */}
      <Section title="Key code snippet">
        <div className="rounded-lg bg-[#0d1117] border border-border overflow-hidden">
          <div className="flex items-center justify-between px-3 py-2 border-b border-border/60">
            <span className="text-[10px] font-mono text-muted-foreground">{node.label}</span>
            <span className="text-[9px] text-muted-foreground/50 uppercase tracking-wider">TypeScript</span>
          </div>
          <div className="px-3 py-3 overflow-x-auto">
            <pre className="text-[10.5px] font-mono leading-relaxed text-[#e2e8f0] whitespace-pre">
              <CodeHighlight code={node.snippet} />
            </pre>
          </div>
        </div>
      </Section>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-2">{title}</p>
      {children}
    </div>
  )
}

function CodeHighlight({ code }: { code: string }) {
  const keywords = ["export", "function", "const", "async", "await", "return", "if", "new", "import", "from", "default", "type", "interface"]
  const lines = code.split("\n")

  return (
    <>
      {lines.map((line, i) => {
        let highlighted = line
        // Very basic syntax highlighting via spans
        const parts: React.ReactNode[] = []
        let remaining = line
        let key = 0

        while (remaining.length > 0) {
          // Strings
          const strMatch = remaining.match(/^(['"`])(.*?)\1/)
          if (strMatch) {
            parts.push(<span key={key++} style={{ color: "#a5f3fc" }}>{strMatch[0]}</span>)
            remaining = remaining.slice(strMatch[0].length)
            continue
          }
          // Keywords
          let found = false
          for (const kw of keywords) {
            if (remaining.startsWith(kw + " ") || remaining.startsWith(kw + "(") || remaining.startsWith(kw + "\n") || remaining === kw) {
              parts.push(<span key={key++} style={{ color: "#93c5fd" }}>{kw}</span>)
              remaining = remaining.slice(kw.length)
              found = true
              break
            }
          }
          if (found) continue
          // Comments
          if (remaining.startsWith("//")) {
            parts.push(<span key={key++} style={{ color: "#6b7280" }}>{remaining}</span>)
            remaining = ""
            continue
          }
          // Default char
          parts.push(<span key={key++}>{remaining[0]}</span>)
          remaining = remaining.slice(1)
        }

        return (
          <div key={i} className="flex">
            <span className="select-none mr-3 text-[9px] text-muted-foreground/30 w-4 text-right shrink-0 leading-5">
              {i + 1}
            </span>
            <span className="leading-5">{parts}</span>
          </div>
        )
      })}
    </>
  )
}

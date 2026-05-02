"use client"

import { useState, useEffect, useRef } from "react"
import { FileCode2, BookOpen, ChevronRight, Hash, Layers, X, ShieldCheck, AlertTriangle, AlertCircle, Lightbulb, CheckCircle2, Loader2, MapPin, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"
import type { GraphNode, QueryResult, ConnectedRepo } from "@/lib/types"
import type { ReviewResult, ReviewIssue } from "@/app/api/review/route"

type Tab = "explanation" | "file" | "review"

interface RightPanelProps {
  result: QueryResult | null
  selectedNode: GraphNode | null
  onClearNode: () => void
  connectedRepo: ConnectedRepo | null
}

export function RightPanel({ result, selectedNode, onClearNode, connectedRepo }: RightPanelProps) {
  const [activeTab, setActiveTab] = useState<Tab>("explanation")
  const reviewCache = useRef<Map<string, ReviewResult>>(new Map())
  const featureReviewCache = useRef<Map<string, ReviewResult>>(new Map())

  // Auto-switch to file tab when a node is selected
  useEffect(() => {
    if (selectedNode) setActiveTab("file")
  }, [selectedNode?.id])

  const tabs: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: "explanation", label: "Explanation", icon: BookOpen },
    { id: "file", label: "File", icon: FileCode2 },
    { id: "review", label: "Review", icon: ShieldCheck },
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
        ) : activeTab === "file" ? (
          <FileDetailsTab node={selectedNode} result={result} onClearNode={onClearNode} />
        ) : (
          <ReviewTab node={selectedNode} result={result} connectedRepo={connectedRepo} reviewCache={reviewCache} featureReviewCache={featureReviewCache} />
        )}
      </div>
    </aside>
  )
}

// ─── Explanation Tab ──────────────────────────────────────────────────────────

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

// ─── File Details Tab ────────────────────────��────────────────────────────────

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

      <Section title="What it does">
        <p className="text-xs text-muted-foreground leading-relaxed">{node.description}</p>
      </Section>

      <Section title="Why it matters">
        <p className="text-xs text-muted-foreground leading-relaxed">{node.role}</p>
      </Section>

      {node.highlighted && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-primary/5 border border-primary/20">
          <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse shrink-0" />
          <span className="text-xs text-primary">Part of the main feature flow path</span>
        </div>
      )}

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

// ─── Review Tab ───────────────────────────────────────────────────────────────

const SEVERITY_CONFIG = {
  critical: {
    icon: AlertCircle,
    color: "text-red-400",
    bg: "bg-red-500/10 border-red-500/20",
    label: "Critical",
  },
  warning: {
    icon: AlertTriangle,
    color: "text-yellow-400",
    bg: "bg-yellow-500/10 border-yellow-500/20",
    label: "Warning",
  },
  suggestion: {
    icon: Lightbulb,
    color: "text-blue-400",
    bg: "bg-blue-500/10 border-blue-500/20",
    label: "Suggestion",
  },
}

function ScoreRing({ score }: { score: number }) {
  const r = 24
  const circumference = 2 * Math.PI * r
  const offset = circumference - (score / 100) * circumference
  const color = score >= 80 ? "#22c55e" : score >= 60 ? "#f97316" : "#ef4444"

  return (
    <div className="relative w-16 h-16 shrink-0">
      <svg className="w-16 h-16 -rotate-90" viewBox="0 0 56 56">
        <circle cx="28" cy="28" r={r} fill="none" stroke="currentColor" strokeWidth="4" className="text-muted/30" />
        <circle
          cx="28" cy="28" r={r}
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 0.8s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-sm font-bold text-foreground leading-none">{score}</span>
        <span className="text-[8px] text-muted-foreground leading-none mt-0.5">/ 100</span>
      </div>
    </div>
  )
}

type ReviewMode = "feature" | "file"

function ReviewTab({
  node,
  result,
  connectedRepo,
  reviewCache,
  featureReviewCache,
}: {
  node: GraphNode | null
  result: QueryResult | null
  connectedRepo: ConnectedRepo | null
  reviewCache: React.RefObject<Map<string, ReviewResult>>
  featureReviewCache: React.RefObject<Map<string, ReviewResult>>
}) {
  const [mode, setMode] = useState<ReviewMode>("feature")
  const [review, setReview] = useState<ReviewResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Restore from appropriate cache when mode or node changes
  useEffect(() => {
    setError(null)
    if (mode === "feature") {
      const cacheKey = result?.query ?? "feature"
      const cached = featureReviewCache.current?.get(cacheKey)
      setReview(cached ?? null)
    } else {
      if (!node) { setReview(null); return }
      const cached = reviewCache.current?.get(node.id)
      setReview(cached ?? null)
    }
  }, [mode, node?.id, result?.query])

  const runReview = async () => {
    setLoading(true)
    setError(null)
    setReview(null)

    try {
      const repoContext = connectedRepo ? `${connectedRepo.fullName} — ${connectedRepo.description || ""}` : undefined

      let body: Record<string, unknown>
      const repoInfo = connectedRepo
        ? { owner: connectedRepo.owner, repo: connectedRepo.name, branch: connectedRepo.branch }
        : {}

      if (mode === "feature" && result) {
        body = {
          files: result.nodes.map((n) => ({ label: n.label, role: n.role, snippet: n.snippet })),
          repoContext,
          ...repoInfo,
        }
      } else if (mode === "file" && node) {
        body = { filePath: node.label, snippet: node.snippet, fileRole: node.role, repoContext, ...repoInfo }
      } else {
        return
      }

      const res = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Review failed")

      // Save to appropriate cache
      if (mode === "feature") {
        featureReviewCache.current?.set(result?.query ?? "feature", data)
      } else if (node) {
        reviewCache.current?.set(node.id, data)
      }
      setReview(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Review failed")
    } finally {
      setLoading(false)
    }
  }

  const canRun = mode === "feature" ? !!result : !!node

  return (
    <div className="p-4 flex flex-col gap-4">

      {/* Mode toggle */}
      <div className="flex gap-1 p-1 rounded-lg bg-secondary/50 border border-border">
        <button
          onClick={() => setMode("feature")}
          className={cn(
            "flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium transition-all duration-150",
            mode === "feature" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Sparkles className="w-3 h-3" />
          Full Feature
        </button>
        <button
          onClick={() => setMode("file")}
          className={cn(
            "flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium transition-all duration-150",
            mode === "file" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          )}
        >
          <FileCode2 className="w-3 h-3" />
          Single File
        </button>
      </div>

      {/* Context info */}
      {mode === "feature" && result && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-primary/5 border border-primary/15">
          <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" />
          <span className="text-xs text-muted-foreground">
            Reviewing <span className="text-foreground font-medium">{result.nodes.length} files</span> across the feature
          </span>
        </div>
      )}
      {mode === "file" && node && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-secondary/50 border border-border min-w-0">
          <FileCode2 className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          <span className="text-xs font-mono text-foreground truncate">{node.label}</span>
        </div>
      )}
      {mode === "file" && !node && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-muted/40 border border-border">
          <AlertCircle className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          <span className="text-xs text-muted-foreground">Select a node in the graph first</span>
        </div>
      )}

      {/* Run button */}
      <button
        onClick={runReview}
        disabled={loading || !canRun}
        className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-150"
      >
        {loading ? (
          <><Loader2 className="w-3 h-3 animate-spin" /> Reviewing...</>
        ) : (
          <><ShieldCheck className="w-3 h-3" /> {review ? "Re-review" : "Run Review"}</>
        )}
      </button>

      {error && (
        <div className="flex items-start gap-2 px-3 py-2.5 rounded-md bg-destructive/10 border border-destructive/20 text-xs text-red-400">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          {error}
        </div>
      )}

      {loading && (
        <div className="flex flex-col items-center justify-center gap-3 py-10">
          <div className="w-10 h-10 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
          <p className="text-xs text-muted-foreground">
            {mode === "feature" ? "Analyzing all feature files..." : "Analyzing code quality..."}
          </p>
        </div>
      )}

      {review && !loading && (
        <>
          {/* Score + summary */}
          <div className="flex items-center gap-4 p-3 rounded-lg bg-secondary/50 border border-border">
            <ScoreRing score={review.score} />
            <div className="flex-1 min-w-0">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium mb-1">Quality Score</p>
              <p className="text-xs text-foreground leading-relaxed">{review.summary}</p>
            </div>
          </div>

          {/* Positives */}
          {review.positives.length > 0 && (
            <Section title="What's good">
              <div className="flex flex-col gap-1.5">
                {review.positives.map((p, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-500 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{p}</span>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Issues */}
          {review.issues.length > 0 && (
            <Section title={`Issues found (${review.issues.length})`}>
              <div className="flex flex-col gap-2">
                {review.issues.map((issue, i) => (
                  <IssueCard key={i} issue={issue} showFile={mode === "feature"} />
                ))}
              </div>
            </Section>
          )}
        </>
      )}

      {!review && !loading && !error && canRun && (
        <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
          <ShieldCheck className="w-8 h-8 text-muted-foreground/30" />
          <p className="text-xs text-muted-foreground/60 leading-relaxed max-w-44 text-balance">
            {mode === "feature"
              ? "Run a holistic AI review across all feature files at once"
              : "Get an AI code quality analysis with actionable per-file feedback"}
          </p>
        </div>
      )}
    </div>
  )
}

function IssueCard({ issue, showFile }: { issue: ReviewIssue; showFile: boolean }) {
  const cfg = SEVERITY_CONFIG[issue.severity]
  const Icon = cfg.icon
  return (
    <div className={cn("rounded-lg border px-3 py-2.5", cfg.bg)}>
      <div className="flex items-center gap-1.5 mb-1">
        <Icon className={cn("w-3.5 h-3.5 shrink-0", cfg.color)} />
        <span className={cn("text-[10px] font-semibold uppercase tracking-wider", cfg.color)}>
          {cfg.label}
        </span>
        {showFile && issue.file && (
          <span className="ml-auto text-[10px] font-mono text-muted-foreground/70 truncate max-w-24">{issue.file}</span>
        )}
      </div>
      <p className="text-xs font-medium text-foreground mb-1">{issue.title}</p>
      <p className="text-xs text-muted-foreground leading-relaxed">{issue.description}</p>
      {issue.line && (
        <div className="flex items-start gap-1.5 mt-2 pt-2 border-t border-white/5">
          <MapPin className="w-3 h-3 text-muted-foreground/60 shrink-0 mt-0.5" />
          <code className="text-[10px] font-mono text-muted-foreground/80 leading-relaxed break-all">{issue.line}</code>
        </div>
      )}
    </div>
  )
}

// ─── Shared helpers ───────────────────────────────────────────────────────────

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
        const parts: React.ReactNode[] = []
        let remaining = line
        let key = 0

        while (remaining.length > 0) {
          const strMatch = remaining.match(/^(['"`])(.*?)\1/)
          if (strMatch) {
            parts.push(<span key={key++} style={{ color: "#a5f3fc" }}>{strMatch[0]}</span>)
            remaining = remaining.slice(strMatch[0].length)
            continue
          }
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
          if (remaining.startsWith("//")) {
            parts.push(<span key={key++} style={{ color: "#6b7280" }}>{remaining}</span>)
            remaining = ""
            continue
          }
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

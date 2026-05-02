"use client"

import { useState, useCallback, useRef, useEffect, Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { Navbar } from "@/components/navbar"
import { LeftSidebar } from "@/components/left-sidebar"
import { GraphCanvas } from "@/components/graph-canvas"
import { RightPanel } from "@/components/right-panel"
import { ConnectRepoModal } from "@/components/connect-repo-modal"
import type { QueryResult, GraphNode, ConnectedRepo } from "@/lib/types"

export default function WatchCodeApp() {
  return (
    <Suspense fallback={null}>
      <WatchCodeAppInner />
    </Suspense>
  )
}

function WatchCodeAppInner() {
  const searchParams = useSearchParams()
  const [connectedRepo, setConnectedRepo] = useState<ConnectedRepo | null>(null)
  const [showRepoModal, setShowRepoModal] = useState(false)

  // Auto-connect from ?repo= query param passed by the landing page
  useEffect(() => {
    const repoParam = searchParams.get("repo")
    if (!repoParam || connectedRepo) return

    const [owner, name] = repoParam.split("/")
    if (!owner || !name) return

    fetch("/api/github/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ owner, name }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.owner) handleConnectRepo(data)
      })
      .catch(() => {})
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])
  const [result, setResult] = useState<QueryResult | null>(null)
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [activeQuery, setActiveQuery] = useState<string | null>(null)
  const [analyzeError, setAnalyzeError] = useState<string | null>(null)
  const [recentQueries, setRecentQueries] = useState<Array<{ id: string; text: string; time: string; cached?: boolean }>>([])
  const recentQueryCounter = useRef(0)
  const resultCache = useRef<Map<string, QueryResult>>(new Map())

  const handleQuery = useCallback(async (query: string) => {
    if (!connectedRepo) {
      setShowRepoModal(true)
      return
    }

    // Serve from cache instantly if available
    const cached = resultCache.current.get(query)
    if (cached) {
      setSelectedNode(null)
      setActiveQuery(query)
      setResult(cached)
      setAnalyzeError(null)
      return
    }

    setIsLoading(true)
    setSelectedNode(null)
    setActiveQuery(query)
    setResult(null)
    setAnalyzeError(null)

    // Add to recents (deduplicate, keep max 10, newest first)
    const newEntry = { id: String(++recentQueryCounter.current), text: query, time: "just now", cached: false }
    setRecentQueries((prev) => {
      const deduped = prev.filter((q) => q.text !== query)
      return [newEntry, ...deduped].slice(0, 10)
    })

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          owner: connectedRepo.owner,
          name: connectedRepo.name,
          branch: connectedRepo.branch,
          query,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || "Analysis failed")
      }

      // Store result in cache and mark recent entry as cached
      resultCache.current.set(query, data)
      setRecentQueries((prev) =>
        prev.map((q) => (q.text === query ? { ...q, cached: true } : q))
      )
      setResult(data)
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : "Analysis failed")
    } finally {
      setIsLoading(false)
    }
  }, [connectedRepo])

  const handleConnectRepo = useCallback((repo: ConnectedRepo) => {
    setConnectedRepo(repo)
    setShowRepoModal(false)
    // Clear any previous results when switching repos
    setResult(null)
    setSelectedNode(null)
    setActiveQuery(null)
    setAnalyzeError(null)
    setRecentQueries([])
    resultCache.current.clear()
  }, [])

  return (
    <div className="flex flex-col h-screen bg-background overflow-hidden">
      <Navbar
        connectedRepo={connectedRepo ? connectedRepo.fullName : null}
        onConnectRepo={() => setShowRepoModal(true)}
      />

      <main className="flex flex-1 min-h-0 overflow-hidden">
        <LeftSidebar
          onQuery={handleQuery}
          isLoading={isLoading}
          activeQuery={activeQuery}
          connectedRepo={connectedRepo}
          recentQueries={recentQueries}
        />

        {!connectedRepo && !isLoading && !result ? (
          <EmptyState onConnect={() => setShowRepoModal(true)} />
        ) : (
          <GraphCanvas
            result={result}
            selectedNode={selectedNode}
            onSelectNode={(node) => setSelectedNode(node)}
            isLoading={isLoading}
            error={analyzeError}
          />
        )}

        <RightPanel
          result={result}
          selectedNode={selectedNode}
          onClearNode={() => setSelectedNode(null)}
          connectedRepo={connectedRepo}
        />
      </main>

      {showRepoModal && (
        <ConnectRepoModal
          onClose={() => setShowRepoModal(false)}
          onConnect={handleConnectRepo}
        />
      )}
    </div>
  )
}

function EmptyState({ onConnect }: { onConnect: () => void }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-6 bg-background px-8">
      {/* Decorative graph illustration */}
      <div className="relative">
        <svg viewBox="0 0 320 200" className="w-72 h-44 opacity-20" fill="none">
          <line x1="80" y1="60" x2="160" y2="100" stroke="#3b82f6" strokeWidth="1.5" strokeDasharray="5 3"/>
          <line x1="160" y1="100" x2="240" y2="60" stroke="#3b82f6" strokeWidth="1.5" strokeDasharray="5 3"/>
          <line x1="160" y1="100" x2="160" y2="160" stroke="#3b82f6" strokeWidth="1.5" strokeDasharray="5 3"/>
          <line x1="80" y1="60" x2="160" y2="160" stroke="#6b7280" strokeWidth="1" strokeDasharray="4 4"/>
          <rect x="44" y="40" width="72" height="38" rx="6" fill="#1e293b" stroke="#3b82f6" strokeWidth="1.5"/>
          <text x="80" y="62" textAnchor="middle" fontSize="9" fill="#93c5fd" fontFamily="monospace">Login.tsx</text>
          <rect x="124" y="82" width="72" height="38" rx="6" fill="#1e293b" stroke="#3b82f6" strokeWidth="1.5"/>
          <text x="160" y="104" textAnchor="middle" fontSize="9" fill="#93c5fd" fontFamily="monospace">authService.ts</text>
          <rect x="204" y="40" width="72" height="38" rx="6" fill="#1e293b" stroke="#3b82f6" strokeWidth="1.5"/>
          <text x="240" y="62" textAnchor="middle" fontSize="9" fill="#93c5fd" fontFamily="monospace">useLogin.ts</text>
          <rect x="124" y="142" width="72" height="38" rx="6" fill="#1a2a1a" stroke="#22c55e" strokeWidth="1.5"/>
          <text x="160" y="164" textAnchor="middle" fontSize="9" fill="#86efac" fontFamily="monospace">User.model.ts</text>
        </svg>
        <div className="absolute inset-0 bg-primary/5 blur-3xl rounded-full scale-75" />
      </div>

      <div className="text-center max-w-xs">
        <h2 className="text-lg font-semibold text-foreground text-balance">
          Understand any codebase feature
        </h2>
        <p className="text-sm text-muted-foreground mt-2 leading-relaxed text-balance">
          Connect a GitHub repository and ask how any feature works. WatchCode maps the full flow across real files.
        </p>
      </div>

      <div className="flex flex-col items-center gap-3">
        <button
          onClick={onConnect}
          className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors duration-150 shadow-lg shadow-primary/20"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
          </svg>
          Connect GitHub
        </button>
        <p className="text-xs text-muted-foreground/50">Connect a repo to start analyzing real code</p>
      </div>
    </div>
  )
}

"use client"

import { useState, useEffect } from "react"
import { Send, Clock, Sparkles, ChevronRight, Loader2, Zap } from "lucide-react"
import { cn } from "@/lib/utils"
import type { ConnectedRepo } from "@/lib/types"

interface RecentQuery {
  id: string
  text: string
  time: string
  cached?: boolean
}

interface LeftSidebarProps {
  onQuery: (query: string) => void
  isLoading: boolean
  activeQuery: string | null
  connectedRepo: ConnectedRepo | null
  recentQueries: RecentQuery[]
}

export function LeftSidebar({ onQuery, isLoading, activeQuery, connectedRepo, recentQueries }: LeftSidebarProps) {
  const [inputValue, setInputValue] = useState("")
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [loadingSuggestions, setLoadingSuggestions] = useState(false)

  // Fetch AI suggestions whenever the connected repo changes
  useEffect(() => {
    if (!connectedRepo) {
      setSuggestions([])
      return
    }

    let cancelled = false
    setLoadingSuggestions(true)
    setSuggestions([])

    fetch("/api/suggestions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        owner: connectedRepo.owner,
        name: connectedRepo.name,
        branch: connectedRepo.branch,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && Array.isArray(data.suggestions)) {
          setSuggestions(data.suggestions)
        }
      })
      .catch(() => {
        // Silently fail — suggestions are non-critical
      })
      .finally(() => {
        if (!cancelled) setLoadingSuggestions(false)
      })

    return () => {
      cancelled = true
    }
  }, [connectedRepo?.owner, connectedRepo?.name])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputValue.trim() || isLoading) return
    onQuery(inputValue.trim())
    setInputValue("")
  }

  const handleSuggestion = (q: string) => {
    if (isLoading) return
    onQuery(q)
  }

  return (
    <aside className="w-72 shrink-0 flex flex-col border-r border-border bg-sidebar h-full overflow-hidden">
      {/* Header */}
      <div className="px-4 pt-5 pb-3">
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
          Query
        </h2>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Ask anything about how a feature works in your codebase.
        </p>
      </div>

      {/* Input */}
      <div className="px-4 pb-4">
        <form onSubmit={handleSubmit} className="relative">
          <textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault()
                handleSubmit(e)
              }
            }}
            rows={3}
            placeholder={'Ask about a feature...\ne.g. "How does login work?"'}
            className={cn(
              "w-full resize-none rounded-lg bg-input border border-border text-sm text-foreground placeholder:text-muted-foreground",
              "px-3 pt-3 pb-9 leading-relaxed",
              "focus:outline-none focus:ring-1 focus:ring-primary/60 focus:border-primary/60",
              "transition-all duration-150"
            )}
          />
          <button
            type="submit"
            disabled={!inputValue.trim() || isLoading}
            className={cn(
              "absolute bottom-2.5 right-2.5 flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all duration-150",
              inputValue.trim() && !isLoading
                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                : "bg-muted text-muted-foreground cursor-not-allowed"
            )}
          >
            {isLoading ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Send className="w-3 h-3" />
            )}
            {isLoading ? "Analyzing..." : "Analyze"}
          </button>
        </form>
      </div>

      {/* Suggestions */}
      <div className="px-4 pb-4">
        <div className="flex items-center gap-1.5 mb-2">
          <Sparkles className="w-3 h-3 text-primary" />
          <span className="text-xs font-medium text-muted-foreground">Suggestions</span>
          {loadingSuggestions && (
            <Loader2 className="w-3 h-3 text-muted-foreground/50 animate-spin ml-auto" />
          )}
        </div>
        <div className="flex flex-col gap-1">
          {loadingSuggestions ? (
            // Skeleton placeholders
            [1, 2, 3].map((i) => (
              <div
                key={i}
                className="w-full h-8 rounded-md bg-secondary/40 border border-border/30 animate-pulse"
                style={{ opacity: 1 - i * 0.15 }}
              />
            ))
          ) : suggestions.length > 0 ? (
            suggestions.map((q) => (
              <button
                key={q}
                onClick={() => handleSuggestion(q)}
                disabled={isLoading}
                className="w-full text-left px-3 py-2 rounded-md bg-secondary/50 border border-border/50 text-xs text-muted-foreground hover:text-foreground hover:bg-secondary hover:border-border transition-all duration-150 leading-relaxed"
              >
                {q}
              </button>
            ))
          ) : (
            <p className="text-xs text-muted-foreground/50 px-1 leading-relaxed">
              {connectedRepo
                ? "Could not load suggestions."
                : "Connect a repo to see suggestions."}
            </p>
          )}
        </div>
      </div>

      {/* Divider */}
      <div className="mx-4 border-t border-border" />

      {/* Recent queries */}
      <div className="px-4 pt-4 flex-1 overflow-y-auto min-h-0">
        <div className="flex items-center gap-1.5 mb-2">
          <Clock className="w-3 h-3 text-muted-foreground" />
          <span className="text-xs font-medium text-muted-foreground">Recent</span>
        </div>
        <div className="flex flex-col gap-0.5">
          {recentQueries.length === 0 ? (
            <p className="text-xs text-muted-foreground/50 px-1 leading-relaxed">
              Your queries will appear here.
            </p>
          ) : (
            recentQueries.map((q) => (
              <button
                key={q.id}
                onClick={() => handleSuggestion(q.text)}
                disabled={isLoading}
                className={cn(
                  "group w-full flex items-center justify-between px-3 py-2 rounded-md text-xs transition-all duration-150",
                  activeQuery === q.text
                    ? "bg-primary/10 text-foreground border border-primary/20"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                )}
              >
                <span className="truncate text-left leading-relaxed">{q.text}</span>
                <div className="flex items-center gap-1.5 shrink-0 ml-2">
                  {q.cached && (
                    <span title="Cached — loads instantly" className="flex items-center gap-0.5 text-[10px] text-primary/70">
                      <Zap className="w-2.5 h-2.5" />
                    </span>
                  )}
                  <span className="text-[10px] text-muted-foreground/60">{q.time}</span>
                  <ChevronRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-border">
        <p className="text-[10px] text-muted-foreground/60 leading-relaxed">
          Powered by AI · Reads your repo structure
        </p>
      </div>
    </aside>
  )
}

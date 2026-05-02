"use client"

import { useState } from "react"
import { Send, Clock, Sparkles, ChevronRight, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

const SUGGESTED_QUERIES = [
  "How does authentication work?",
  "How is payment processed?",
  "How does the API rate limiting work?",
  "How are notifications sent?",
]

const RECENT_QUERIES = [
  { id: 1, text: "How does login work?", time: "2m ago" },
  { id: 2, text: "How is JWT verified?", time: "14m ago" },
  { id: 3, text: "How does the cache invalidate?", time: "1h ago" },
  { id: 4, text: "How are emails sent?", time: "3h ago" },
]

interface LeftSidebarProps {
  onQuery: (query: string) => void
  isLoading: boolean
  activeQuery: string | null
}

export function LeftSidebar({ onQuery, isLoading, activeQuery }: LeftSidebarProps) {
  const [inputValue, setInputValue] = useState("")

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
        </div>
        <div className="flex flex-col gap-1">
          {SUGGESTED_QUERIES.map((q) => (
            <button
              key={q}
              onClick={() => handleSuggestion(q)}
              disabled={isLoading}
              className="w-full text-left px-3 py-2 rounded-md bg-secondary/50 border border-border/50 text-xs text-muted-foreground hover:text-foreground hover:bg-secondary hover:border-border transition-all duration-150 leading-relaxed"
            >
              {q}
            </button>
          ))}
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
          {RECENT_QUERIES.map((q) => (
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
                <span className="text-[10px] text-muted-foreground/60">{q.time}</span>
                <ChevronRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </button>
          ))}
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

"use client"

import { useState } from "react"
import { Github, Search, X, Star, GitFork, CheckCircle2, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

const MOCK_REPOS = [
  { name: "acme/nextjs-commerce", stars: "4.2k", forks: "892", lang: "TypeScript", private: false },
  { name: "acme/api-gateway", stars: "1.1k", forks: "234", lang: "TypeScript", private: true },
  { name: "acme/mobile-app", stars: "889", forks: "145", lang: "TypeScript", private: false },
  { name: "acme/dashboard", stars: "2.3k", forks: "467", lang: "TypeScript", private: false },
  { name: "acme/auth-service", stars: "567", forks: "89", lang: "Go", private: true },
]

interface ConnectRepoModalProps {
  onClose: () => void
  onConnect: (repo: string) => void
}

export function ConnectRepoModal({ onClose, onConnect }: ConnectRepoModalProps) {
  const [search, setSearch] = useState("")
  const [connecting, setConnecting] = useState<string | null>(null)

  const filtered = MOCK_REPOS.filter((r) =>
    r.name.toLowerCase().includes(search.toLowerCase())
  )

  const handleConnect = (repo: string) => {
    setConnecting(repo)
    setTimeout(() => {
      onConnect(repo)
      setConnecting(null)
    }, 1200)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative z-10 w-full max-w-lg bg-card border border-border rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-foreground/10 flex items-center justify-center">
              <Github className="w-4 h-4 text-foreground" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">Connect a repository</p>
              <p className="text-[11px] text-muted-foreground">Select a repo to start analyzing</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search */}
        <div className="px-5 py-3 border-b border-border">
          <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-input border border-border focus-within:border-primary/60 focus-within:ring-1 focus-within:ring-primary/30 transition-all">
            <Search className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <input
              type="text"
              placeholder="Search repositories..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
              autoFocus
            />
          </div>
        </div>

        {/* Repo list */}
        <div className="divide-y divide-border max-h-72 overflow-y-auto">
          {filtered.map((repo) => (
            <div
              key={repo.name}
              className="flex items-center justify-between px-5 py-3.5 hover:bg-secondary/40 transition-colors duration-100"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-mono text-foreground truncate">{repo.name}</span>
                  {repo.private && (
                    <span className="text-[9px] text-muted-foreground bg-muted rounded-full px-1.5 py-0.5 uppercase tracking-wider font-medium shrink-0">
                      Private
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                    <div className="w-2 h-2 rounded-full bg-blue-400" />
                    {repo.lang}
                  </span>
                  <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                    <Star className="w-2.5 h-2.5" />
                    {repo.stars}
                  </span>
                  <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                    <GitFork className="w-2.5 h-2.5" />
                    {repo.forks}
                  </span>
                </div>
              </div>

              <button
                onClick={() => handleConnect(repo.name)}
                disabled={connecting !== null}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-150 shrink-0 ml-3",
                  connecting === repo.name
                    ? "bg-green-500/10 text-green-400 border border-green-500/20 cursor-not-allowed"
                    : "bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20"
                )}
              >
                {connecting === repo.name ? (
                  <>
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Connecting
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3 h-3" />
                    Connect
                  </>
                )}
              </button>
            </div>
          ))}

          {filtered.length === 0 && (
            <div className="py-8 text-center">
              <p className="text-sm text-muted-foreground">No repositories found</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-border bg-secondary/20">
          <p className="text-[11px] text-muted-foreground/60">
            Don&apos;t see your repo? Make sure WatchCode has access in your GitHub settings.
          </p>
        </div>
      </div>
    </div>
  )
}

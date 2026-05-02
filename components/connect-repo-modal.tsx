"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Github, Search, X, Star, Link2, CheckCircle2, Loader2, AlertCircle, GitBranch } from "lucide-react"
import { cn } from "@/lib/utils"
import type { ConnectedRepo } from "@/lib/types"

type ModalTab = "search" | "url"

interface SearchRepo {
  fullName: string
  description: string | null
  stars: number
  language: string | null
  branch: string
}

interface ConnectRepoModalProps {
  onClose: () => void
  onConnect: (repo: ConnectedRepo) => void
}

function parseGitHubUrl(input: string): { owner: string; name: string } | null {
  const clean = input.trim().replace(/\.git$/, "")
  // Full URL: https://github.com/owner/repo or github.com/owner/repo
  const urlMatch = clean.match(/(?:https?:\/\/)?github\.com\/([^/\s]+)\/([^/\s]+)/)
  if (urlMatch) return { owner: urlMatch[1], name: urlMatch[2] }
  // Shorthand: owner/repo
  const shortMatch = clean.match(/^([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)$/)
  if (shortMatch) return { owner: shortMatch[1], name: shortMatch[2] }
  return null
}

export function ConnectRepoModal({ onClose, onConnect }: ConnectRepoModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>("search")

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      <div className="relative z-10 w-full max-w-lg bg-card border border-border rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-foreground/10 flex items-center justify-center">
              <Github className="w-4 h-4 text-foreground" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">Connect a repository</p>
              <p className="text-[11px] text-muted-foreground">Search or paste a GitHub URL</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-border">
          {(["search", "url"] as ModalTab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                "flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition-all duration-150",
                activeTab === tab
                  ? "text-foreground border-b-2 border-primary -mb-px"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tab === "search" ? <Search className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
              {tab === "search" ? "Search" : "Paste URL"}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {activeTab === "search" ? (
          <SearchTab onConnect={onConnect} />
        ) : (
          <UrlTab onConnect={onConnect} />
        )}

        {/* Footer */}
        <div className="px-5 py-3 border-t border-border bg-secondary/20">
          <p className="text-[11px] text-muted-foreground/60">
            Public repos work without auth. Private repos require a GitHub token with read access.
          </p>
        </div>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Search Tab                                                                 */
/* -------------------------------------------------------------------------- */

function SearchTab({ onConnect }: { onConnect: (repo: ConnectedRepo) => void }) {
  const [query, setQuery] = useState("")
  const [repos, setRepos] = useState<SearchRepo[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [connecting, setConnecting] = useState<string | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const doSearch = useCallback(async (q: string) => {
    if (q.length < 2) {
      setRepos([])
      return
    }
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/github/search?q=${encodeURIComponent(q)}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Search failed")
      setRepos(data.repos || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed")
      setRepos([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => doSearch(query), 350)
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [query, doSearch])

  const handleConnect = async (repo: SearchRepo) => {
    setConnecting(repo.fullName)
    const [owner, name] = repo.fullName.split("/")
    onConnect({
      owner,
      name,
      fullName: repo.fullName,
      branch: repo.branch,
      description: repo.description ?? undefined,
      stars: repo.stars,
      language: repo.language ?? undefined,
    })
  }

  return (
    <div>
      {/* Search input */}
      <div className="px-5 py-3 border-b border-border">
        <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-input border border-border focus-within:border-primary/60 focus-within:ring-1 focus-within:ring-primary/30 transition-all">
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 text-muted-foreground shrink-0 animate-spin" />
          ) : (
            <Search className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          )}
          <input
            type="text"
            placeholder="Search GitHub repositories..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
            autoFocus
          />
        </div>
      </div>

      {/* Results */}
      <div className="divide-y divide-border max-h-72 overflow-y-auto">
        {error && (
          <div className="flex items-center gap-2 px-5 py-4 text-sm text-destructive">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        {!loading && !error && repos.length === 0 && query.length >= 2 && (
          <div className="py-8 text-center">
            <p className="text-sm text-muted-foreground">No repositories found</p>
          </div>
        )}

        {!loading && !error && repos.length === 0 && query.length < 2 && (
          <div className="py-8 text-center">
            <p className="text-sm text-muted-foreground/50">Type to search GitHub repositories</p>
          </div>
        )}

        {repos.map((repo) => (
          <RepoRow
            key={repo.fullName}
            repo={repo}
            isConnecting={connecting === repo.fullName}
            onConnect={() => handleConnect(repo)}
            disabled={connecting !== null}
          />
        ))}
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  URL Tab                                                                    */
/* -------------------------------------------------------------------------- */

function UrlTab({ onConnect }: { onConnect: (repo: ConnectedRepo) => void }) {
  const [url, setUrl] = useState("")
  const [validating, setValidating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [preview, setPreview] = useState<ConnectedRepo | null>(null)

  const handleValidate = async () => {
    const parsed = parseGitHubUrl(url)
    if (!parsed) {
      setError("Could not parse URL. Try: https://github.com/owner/repo or owner/repo")
      return
    }

    setValidating(true)
    setError(null)
    setPreview(null)

    try {
      const res = await fetch("/api/github/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Validation failed")
      setPreview(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reach repository")
    } finally {
      setValidating(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleValidate()
  }

  return (
    <div className="px-5 py-4 flex flex-col gap-3">
      <div>
        <label className="text-[11px] text-muted-foreground uppercase tracking-wider font-medium block mb-2">
          Repository URL or shorthand
        </label>
        <div className="flex gap-2">
          <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-lg bg-input border border-border focus-within:border-primary/60 focus-within:ring-1 focus-within:ring-primary/30 transition-all">
            <Link2 className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <input
              type="text"
              placeholder="https://github.com/owner/repo"
              value={url}
              onChange={(e) => { setUrl(e.target.value); setError(null); setPreview(null) }}
              onKeyDown={handleKeyDown}
              className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none font-mono"
              autoFocus
            />
          </div>
          <button
            onClick={handleValidate}
            disabled={validating || !url.trim()}
            className={cn(
              "flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-150 shrink-0",
              validating || !url.trim()
                ? "bg-muted text-muted-foreground cursor-not-allowed"
                : "bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20"
            )}
          >
            {validating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Validate"}
          </button>
        </div>
        <p className="text-[10px] text-muted-foreground/50 mt-1.5">
          Supports: github.com/owner/repo, https://github.com/owner/repo, or owner/repo
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive">
          <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {preview && (
        <div className="rounded-lg border border-border bg-secondary/30 overflow-hidden">
          <div className="flex items-start justify-between p-3 gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <Github className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                <span className="text-sm font-mono text-foreground font-medium truncate">{preview.fullName}</span>
              </div>
              {preview.description && (
                <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{preview.description}</p>
              )}
              <div className="flex items-center gap-3 mt-2">
                {preview.language && (
                  <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                    <div className="w-2 h-2 rounded-full bg-blue-400" />
                    {preview.language}
                  </span>
                )}
                {typeof preview.stars === "number" && (
                  <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                    <Star className="w-2.5 h-2.5" />
                    {preview.stars.toLocaleString()}
                  </span>
                )}
                <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                  <GitBranch className="w-2.5 h-2.5" />
                  {preview.branch}
                </span>
              </div>
            </div>
            <button
              onClick={() => onConnect(preview)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 transition-all duration-150 shrink-0"
            >
              <CheckCircle2 className="w-3 h-3" />
              Connect
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Shared repo row                                                            */
/* -------------------------------------------------------------------------- */

function RepoRow({
  repo,
  isConnecting,
  onConnect,
  disabled,
}: {
  repo: SearchRepo
  isConnecting: boolean
  onConnect: () => void
  disabled: boolean
}) {
  return (
    <div className="flex items-center justify-between px-5 py-3.5 hover:bg-secondary/40 transition-colors duration-100">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-sm font-mono text-foreground truncate">{repo.fullName}</span>
        </div>
        {repo.description && (
          <p className="text-[11px] text-muted-foreground truncate mb-1">{repo.description}</p>
        )}
        <div className="flex items-center gap-3">
          {repo.language && (
            <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <div className="w-2 h-2 rounded-full bg-blue-400" />
              {repo.language}
            </span>
          )}
          <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
            <Star className="w-2.5 h-2.5" />
            {repo.stars.toLocaleString()}
          </span>
          <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
            <GitBranch className="w-2.5 h-2.5" />
            {repo.branch}
          </span>
        </div>
      </div>

      <button
        onClick={onConnect}
        disabled={disabled}
        className={cn(
          "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-150 shrink-0 ml-3",
          isConnecting
            ? "bg-green-500/10 text-green-400 border border-green-500/20 cursor-not-allowed"
            : "bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 disabled:opacity-50 disabled:cursor-not-allowed"
        )}
      >
        {isConnecting ? (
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
  )
}

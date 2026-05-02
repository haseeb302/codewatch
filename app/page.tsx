"use client"

import { useState, useRef } from "react"
import { useRouter } from "next/navigation"
import { Github, ArrowRight, Loader2, AlertCircle, ShieldCheck, GitBranch, FileCode2, CheckCircle2, Layers } from "lucide-react"
import { cn } from "@/lib/utils"

function parseGitHubUrl(input: string): { owner: string; name: string } | null {
  const clean = input.trim().replace(/\.git$/, "")
  const urlMatch = clean.match(/(?:https?:\/\/)?github\.com\/([^/\s]+)\/([^/\s]+)/)
  if (urlMatch) return { owner: urlMatch[1], name: urlMatch[2] }
  const shortMatch = clean.match(/^([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)$/)
  if (shortMatch) return { owner: shortMatch[1], name: shortMatch[2] }
  return null
}

const EXAMPLE_REPOS = [
  "haseeb302/auditmypage",
  "vercel/next.js",
  "supabase/supabase",
  "facebook/react",
  "shadcn-ui/ui",
]

export default function LandingPage() {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [url, setUrl] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (value?: string) => {
    const input = value ?? url
    const parsed = parseGitHubUrl(input)
    if (!parsed) {
      setError("Could not parse that URL. Try: github.com/owner/repo or owner/repo")
      return
    }

    setLoading(true)
    setError(null)

    try {
      const res = await fetch("/api/github/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Repository not found or inaccessible")
      router.push(`/app?repo=${encodeURIComponent(`${parsed.owner}/${parsed.name}`)}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reach repository")
      setLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") handleSubmit()
  }

  const handleExample = (repo: string) => {
    setUrl(repo)
    setError(null)
    handleSubmit(repo)
  }

  return (
    <main className="min-h-screen bg-background flex flex-col">

      {/* Top bar */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-border/50">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-primary/20 border border-primary/30 flex items-center justify-center">
            <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 text-primary" fill="currentColor">
              <circle cx="4" cy="4" r="2" />
              <circle cx="12" cy="4" r="2" />
              <circle cx="8" cy="12" r="2" />
              <line x1="4" y1="6" x2="8" y2="10" stroke="currentColor" strokeWidth="1.5" />
              <line x1="12" y1="6" x2="8" y2="10" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </div>
          <span className="text-sm font-semibold text-foreground tracking-tight">WatchCode</span>
        </div>
        <a
          href="https://github.com"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border text-xs text-muted-foreground hover:text-foreground hover:border-border/80 transition-colors duration-150"
        >
          <Github className="w-3.5 h-3.5" />
          GitHub
        </a>
      </header>

      {/* Hero */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 pb-24 relative overflow-hidden">

        {/* Left floating cards — 2 cards */}
        <div className="hidden xl:flex flex-col gap-4 absolute left-8 top-1/2 -translate-y-1/2 w-56">
          {/* Card 1: File graph node */}
          <div className="rounded-xl border border-border bg-card/80 backdrop-blur-sm p-3.5 shadow-lg shadow-black/20 rotate-[-2deg] hover:rotate-0 transition-transform duration-300">
            <div className="flex items-center gap-2 mb-2.5">
              <div className="w-6 h-6 rounded-md bg-primary/15 border border-primary/25 flex items-center justify-center shrink-0">
                <FileCode2 className="w-3 h-3 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-mono text-foreground truncate">authService.ts</p>
                <p className="text-[10px] text-muted-foreground">service</p>
              </div>
              <div className="ml-auto w-2 h-2 rounded-full bg-primary shrink-0" />
            </div>
            <p className="text-[10px] text-muted-foreground leading-relaxed">
              Validates JWT tokens, manages session state, and exposes <span className="text-foreground font-mono">signIn()</span> and <span className="text-foreground font-mono">signOut()</span> endpoints.
            </p>
          </div>

          {/* Card 2: Step explanation */}
          <div className="rounded-xl border border-border bg-card/80 backdrop-blur-sm p-3.5 shadow-lg shadow-black/20 rotate-[1.5deg] hover:rotate-0 transition-transform duration-300">
            <div className="flex items-center gap-2 mb-2.5">
              <div className="w-5 h-5 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center shrink-0 text-[10px] font-bold text-primary">2</div>
              <p className="text-[11px] font-medium text-foreground">Token is validated</p>
            </div>
            <p className="text-[10px] text-muted-foreground leading-relaxed">
              <span className="font-mono text-foreground">verifyJWT()</span> decodes the Bearer token, checks expiry, and attaches the user payload to <span className="font-mono text-foreground">req.user</span>.
            </p>
            <div className="flex items-center gap-1 mt-2 pt-2 border-t border-border/50">
              <GitBranch className="w-3 h-3 text-muted-foreground/50" />
              <span className="text-[10px] font-mono text-muted-foreground/60">middleware/auth.ts</span>
            </div>
          </div>
        </div>

        {/* Right floating cards — 3 cards */}
        <div className="hidden xl:flex flex-col gap-4 absolute right-8 top-1/2 -translate-y-1/2 w-56">
          {/* Card 3: Code review score */}
          <div className="rounded-xl border border-border bg-card/80 backdrop-blur-sm p-3.5 shadow-lg shadow-black/20 rotate-[2deg] hover:rotate-0 transition-transform duration-300">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                <span className="text-[11px] font-medium text-foreground">Code Review</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-5 h-5 rounded-full border-2 border-primary flex items-center justify-center">
                  <span className="text-[8px] font-bold text-primary">87</span>
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-start gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-yellow-500/80 mt-1 shrink-0" />
                <p className="text-[10px] text-muted-foreground leading-relaxed">Missing error boundary around async <span className="font-mono text-foreground">fetchUser()</span> call on line 42.</p>
              </div>
              <div className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3 h-3 text-green-500 shrink-0 mt-0.5" />
                <p className="text-[10px] text-muted-foreground leading-relaxed">Clean separation of auth logic from UI concerns.</p>
              </div>
            </div>
          </div>

          {/* Card 4: Feature graph overview */}
          <div className="rounded-xl border border-border bg-card/80 backdrop-blur-sm p-3.5 shadow-lg shadow-black/20 rotate-[-1.5deg] hover:rotate-0 transition-transform duration-300">
            <div className="flex items-center gap-2 mb-3">
              <Layers className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="text-[11px] font-medium text-foreground">Feature Flow</span>
              <span className="ml-auto text-[10px] text-muted-foreground">6 files</span>
            </div>
            <div className="flex flex-col gap-1.5">
              {["LoginForm.tsx", "useAuth.ts", "authService.ts", "middleware/auth.ts"].map((file, i) => (
                <div key={file} className="flex items-center gap-2">
                  <div className={cn(
                    "w-1.5 h-1.5 rounded-full shrink-0",
                    i < 2 ? "bg-primary" : "bg-muted-foreground/40"
                  )} />
                  <span className="text-[10px] font-mono text-muted-foreground truncate">{file}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Card 5: AI suggestion chip */}
          <div className="rounded-xl border border-primary/20 bg-primary/5 backdrop-blur-sm p-3.5 shadow-lg shadow-black/20 rotate-[1deg] hover:rotate-0 transition-transform duration-300">
            <p className="text-[10px] text-muted-foreground mb-2">Suggested query</p>
            <p className="text-[11px] text-foreground font-medium leading-relaxed">&ldquo;How does the payment checkout flow work?&rdquo;</p>
            <div className="flex items-center gap-1.5 mt-2.5">
              <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              <span className="text-[10px] text-primary">AI-generated for this repo</span>
            </div>
          </div>
        </div>

        {/* Badge */}
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full border border-primary/20 bg-primary/5 mb-8">
          <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
          <span className="text-[11px] text-primary font-medium tracking-wide uppercase">AI-Powered Codebase Explorer</span>
        </div>

        {/* Headline */}
        <h1 className="text-5xl sm:text-6xl font-extrabold text-foreground text-center text-balance leading-[1.04] tracking-[-0.03em] max-w-2xl mb-5" style={{ fontFamily: "var(--font-display, 'Bricolage Grotesque', sans-serif)" }}>
          Understand any codebase<br />
          <span className="text-primary">like you wrote it.</span>
        </h1>

        {/* Subheadline */}
        <p className="text-base text-muted-foreground text-center text-balance max-w-md leading-relaxed mb-10">
          Paste a GitHub repo URL. Ask how any feature works. WatchCode maps the full execution flow across real files with AI.
        </p>

        {/* Input */}
        <div className="w-full max-w-xl">
          <div
            className={cn(
              "flex items-center gap-3 px-4 py-3 rounded-xl border bg-card transition-all duration-150",
              error
                ? "border-destructive/50 ring-1 ring-destructive/20"
                : "border-border focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/20"
            )}
          >
            <Github className="w-4 h-4 text-muted-foreground shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={url}
              onChange={(e) => { setUrl(e.target.value); setError(null) }}
              onKeyDown={handleKeyDown}
              placeholder="github.com/owner/repo"
              className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground/50 outline-none font-mono"
              disabled={loading}
              autoFocus
            />
            <button
              onClick={() => handleSubmit()}
              disabled={loading || !url.trim()}
              className={cn(
                "flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-medium transition-all duration-150 shrink-0",
                loading || !url.trim()
                  ? "bg-muted text-muted-foreground cursor-not-allowed"
                  : "bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm shadow-primary/20"
              )}
            >
              {loading ? (
                <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Connecting</>
              ) : (
                <><ArrowRight className="w-3.5 h-3.5" /> Explore</>
              )}
            </button>
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 mt-2.5 px-1 text-xs text-destructive">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {error}
            </div>
          )}

          {/* Example repos */}
          <div className="flex items-center gap-2 mt-4 flex-wrap justify-center">
            <span className="text-[11px] text-muted-foreground/50">Try:</span>
            {EXAMPLE_REPOS.map((repo) => (
              <button
                key={repo}
                onClick={() => handleExample(repo)}
                disabled={loading}
                className="text-[11px] font-mono text-muted-foreground hover:text-primary border border-border hover:border-primary/40 px-2.5 py-1 rounded-md transition-colors duration-150 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {repo}
              </button>
            ))}
          </div>
        </div>

        {/* Feature hints */}
        <div className="flex items-center gap-8 mt-14 flex-wrap justify-center">
          {[
            { label: "Visual file graph", detail: "See how files connect" },
            { label: "AI explanations", detail: "Step-by-step walkthroughs" },
            { label: "Code review", detail: "Full feature analysis" },
          ].map(({ label, detail }) => (
            <div key={label} className="flex flex-col items-center gap-1 text-center">
              <span className="text-xs font-medium text-foreground/80">{label}</span>
              <span className="text-[11px] text-muted-foreground/50">{detail}</span>
            </div>
          ))}
        </div>
      </div>
    </main>
  )
}

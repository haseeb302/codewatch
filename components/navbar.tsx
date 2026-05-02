"use client"

import { useState } from "react"
import { Github, ChevronDown, Eye, GitBranch, CheckCircle2 } from "lucide-react"
import { cn } from "@/lib/utils"

interface NavbarProps {
  connectedRepo: string | null
  onConnectRepo: () => void
}

export function Navbar({ connectedRepo, onConnectRepo }: NavbarProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false)

  return (
    <header className="h-12 flex items-center justify-between px-4 border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-50">
      {/* Logo */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-primary flex items-center justify-center">
            <Eye className="w-3.5 h-3.5 text-primary-foreground" />
          </div>
          <span className="font-semibold text-sm tracking-tight text-foreground">
            watch<span className="text-primary">code</span>
          </span>
        </div>

        <div className="w-px h-4 bg-border" />

        <div className="flex items-center gap-1.5">
          <GitBranch className="w-3.5 h-3.5 text-muted-foreground" />
          <span className="text-xs text-muted-foreground font-mono">main</span>
        </div>
      </div>

      {/* Center nav */}
      <nav className="hidden md:flex items-center gap-1">
        {["Explore", "History", "Docs"].map((item) => (
          <button
            key={item}
            className="px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground rounded-md hover:bg-secondary transition-colors duration-150"
          >
            {item}
          </button>
        ))}
      </nav>

      {/* Right: GitHub connect */}
      <div className="flex items-center gap-2">
        {connectedRepo ? (
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="relative flex items-center gap-2 px-3 py-1.5 rounded-md bg-secondary border border-border text-xs text-foreground hover:bg-muted transition-colors duration-150"
          >
            <Github className="w-3.5 h-3.5 text-muted-foreground" />
            <CheckCircle2 className="w-3 h-3 text-green-500" />
            <span className="font-mono">{connectedRepo}</span>
            <ChevronDown className={cn("w-3 h-3 text-muted-foreground transition-transform duration-150", dropdownOpen && "rotate-180")} />

            {dropdownOpen && (
              <div className="absolute top-full right-0 mt-1.5 w-48 rounded-md bg-card border border-border shadow-xl py-1 z-50">
                <div className="px-3 py-2 border-b border-border">
                  <p className="text-xs text-muted-foreground">Connected repository</p>
                  <p className="text-xs font-mono text-foreground mt-0.5">{connectedRepo}</p>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); setDropdownOpen(false); onConnectRepo(); }}
                  className="w-full text-left px-3 py-2 text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors duration-150"
                >
                  Change repository
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); setDropdownOpen(false); }}
                  className="w-full text-left px-3 py-2 text-xs text-destructive hover:bg-secondary transition-colors duration-150"
                >
                  Disconnect
                </button>
              </div>
            )}
          </button>
        ) : (
          <button
            onClick={onConnectRepo}
            className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 transition-colors duration-150"
          >
            <Github className="w-3.5 h-3.5" />
            Connect GitHub
          </button>
        )}
      </div>
    </header>
  )
}

import { generateText, Output } from "ai"
import { createOpenAI } from "@ai-sdk/openai"
import { queryResultSchema } from "@/lib/query-result-schema"

// Score a file path by relevance to the query keywords
function scoreFile(path: string, keywords: string[]): number {
  const lower = path.toLowerCase()
  let score = 0
  for (const kw of keywords) {
    if (lower.includes(kw)) score += 3
  }
  // Prefer source files over configs/lock files
  if (/\.(ts|tsx|js|jsx|py|go|rb|java|rs|swift|kt)$/.test(lower)) score += 2
  if (/\/(test|spec|__tests__|node_modules|\.git|dist|build|coverage)\//.test(lower)) score -= 5
  if (/(package-lock|yarn\.lock|\.min\.|\.map$)/.test(lower)) score -= 3
  return score
}

function extractKeywords(query: string): string[] {
  return query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !["how", "does", "the", "work", "what", "this", "that", "with", "for", "are"].includes(w))
}

async function githubFetch(url: string, token?: string) {
  const headers: Record<string, string> = { Accept: "application/vnd.github+json" }
  if (token) headers["Authorization"] = `Bearer ${token}`
  const res = await fetch(url, { headers })
  if (!res.ok) throw new Error(`GitHub API error ${res.status} for ${url}`)
  return res.json()
}

const SYSTEM_PROMPT = `You are WatchCode, an expert codebase analyst. You are given real file contents from a GitHub repository and a user query. Your job is to produce a structured JSON analysis of how the queried feature works across these files.

Return ONLY a valid JSON object — no markdown fences, no explanation, nothing before or after the JSON.

The JSON must match this exact structure:
{
  "query": "<the original user query>",
  "nodes": [
    {
      "id": "<unique-kebab-id>",
      "label": "<filename only, e.g. authService.ts>",
      "type": "<entry | component | service | util | model | middleware>",
      "x": <number>,
      "y": <number>,
      "highlighted": <true if on the main critical path, false otherwise>,
      "description": "<1-2 sentences: what this file does>",
      "role": "<1 sentence: its specific role in this feature>",
      "snippet": "<8-15 lines of the most relevant real code as a string with \\n newlines>"
    }
  ],
  "edges": [
    {
      "from": "<source node id>",
      "to": "<target node id>",
      "highlighted": <boolean>,
      "label": "<calls | imports | renders | POST /path | uses>"
    }
  ],
  "explanation": [
    {
      "step": <number starting at 1>,
      "title": "<short action title>",
      "file": "<filename>",
      "description": "<2-3 sentences explaining what happens at this step>"
    }
  ]
}

Layout rules for x/y coordinates:
- Entry points: x=160, y=80
- Each layer shifts right by ~220px
- Secondary nodes shift down ~180px from their primary counterpart
- Keep all nodes within a 900x500 bounding box

Rules:
- Include 4-8 nodes total (only the most relevant files)
- Snippets must use real code from the provided file contents
- All node ids must be unique kebab-case strings
- Every edge "from" and "to" must reference a valid node id
- explanation steps must follow the logical execution order`

export async function POST(req: Request) {
  const { owner, name, branch, query } = await req.json()

  if (!owner || !name || !query) {
    return Response.json({ error: "Missing required fields: owner, name, query" }, { status: 400 })
  }

  const token = process.env.GITHUB_TOKEN
  if (!token) {
    return Response.json({ error: "GITHUB_TOKEN is not configured" }, { status: 500 })
  }

  const openaiKey = process.env.OPENAI_API_KEY
  if (!openaiKey) {
    return Response.json({ error: "OPENAI_API_KEY is not configured" }, { status: 500 })
  }

  const openai = createOpenAI({ apiKey: openaiKey })
  const defaultBranch = branch || "main"
  const keywords = extractKeywords(query)

  try {
    // Phase 1: Fetch the full file tree from GitHub REST (free, no LLM)
    let treeData: { tree: Array<{ path: string; type: string; size?: number }> }
    try {
      treeData = await githubFetch(
        `https://api.github.com/repos/${owner}/${name}/git/trees/${defaultBranch}?recursive=1`,
        token
      )
    } catch {
      // Fallback to "master" if "main" fails
      try {
        treeData = await githubFetch(
          `https://api.github.com/repos/${owner}/${name}/git/trees/master?recursive=1`,
          token
        )
      } catch {
        return Response.json({ error: `Could not fetch file tree for ${owner}/${name}. Check the branch name and repo access.` }, { status: 502 })
      }
    }

    const allFiles = (treeData.tree || []).filter((f) => f.type === "blob" && f.path)

    if (allFiles.length === 0) {
      return Response.json({ error: "Repository appears to be empty or has no readable files." }, { status: 502 })
    }

    // Phase 2: Score files by relevance and pick the top 6
    const scored = allFiles
      .map((f) => ({ path: f.path, score: scoreFile(f.path, keywords) }))
      .filter((f) => f.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)

    // If no files scored positively, take the top 6 source files by path heuristic
    const topFiles =
      scored.length >= 2
        ? scored
        : allFiles
            .filter((f) => /\.(ts|tsx|js|jsx|py|go|rb|java)$/.test(f.path))
            .filter((f) => !/node_modules|dist|build/.test(f.path))
            .slice(0, 6)
            .map((f) => ({ path: f.path, score: 0 }))

    // Phase 3: Fetch real file contents from GitHub REST (free, no LLM)
    const fileContents = await Promise.allSettled(
      topFiles.map(async (f) => {
        const data = await githubFetch(
          `https://api.github.com/repos/${owner}/${name}/contents/${f.path}?ref=${defaultBranch}`,
          token
        )
        const content = Buffer.from(data.content, "base64").toString("utf-8")
        // Trim to first 200 lines to keep tokens manageable
        const trimmed = content.split("\n").slice(0, 200).join("\n")
        return { path: f.path, content: trimmed }
      })
    )

    const successfulFiles = fileContents
      .filter((r): r is PromiseFulfilledResult<{ path: string; content: string }> => r.status === "fulfilled")
      .map((r) => r.value)

    if (successfulFiles.length === 0) {
      return Response.json({ error: "Could not read any file contents from this repository." }, { status: 502 })
    }

    const fileContext = successfulFiles
      .map((f) => `=== FILE: ${f.path} ===\n${f.content}`)
      .join("\n\n")

    // Phase 4: Single focused LLM call — no tools, just file context → structured JSON
    const { experimental_output } = await generateText({
      model: openai("gpt-4o-mini"),
      experimental_output: Output.object({ schema: queryResultSchema }),
      maxOutputTokens: 4000,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `Repository: ${owner}/${name}
Query: "${query}"

Here are the relevant file contents:

${fileContext}

Analyze how this feature works across these files and return the structured JSON.`,
        },
      ],
    })

    if (!experimental_output) {
      return Response.json({ error: "The model did not return a structured analysis. Please try again." }, { status: 502 })
    }

    const normalized = {
      ...experimental_output,
      edges: experimental_output.edges.map((e) => ({
        ...e,
        label: e.label ?? undefined,
      })),
    }

    return Response.json(normalized)
  } catch (err) {
    console.error("[analyze] Error:", err)
    const message = err instanceof Error ? err.message : "Analysis failed"
    return Response.json({ error: message }, { status: 500 })
  }
}

import { createMCPClient } from "@ai-sdk/mcp"
import { generateText, Output } from "ai"
import { createOpenAI } from "@ai-sdk/openai"
import { queryResultSchema } from "@/lib/query-result-schema"

const EXPLORE_SYSTEM_PROMPT = `You are WatchCode, an expert codebase analysis assistant. Your job is to explore a GitHub repository and gather detailed information about how a specific feature works.

## Your Process

1. **Explore the repo structure first** — call list_directory or get_file_contents on the root to understand the project layout (src/, app/, lib/, server/, etc.)
2. **Identify the most relevant files** — based on the query, determine which directories likely contain the feature (e.g. auth → /auth, /middleware, /services; payments → /checkout, /payment, /stripe)
3. **Read the actual file contents** — use get_file_contents on the 4-6 most relevant files. Read real code, not just filenames.
4. **Infer relationships from imports** — look at import statements to discover dependencies between files.

## Output

Write a detailed plain-text report of your findings with these sections:
- FILES: list each file path and a 1-sentence description
- RELATIONSHIPS: describe which files call/import/render which
- CODE SNIPPETS: for each file, include the 8-15 most relevant lines of actual code
- FLOW: describe the end-to-end flow of the feature step by step

Be thorough and specific. Include real file paths and real code.`

const STRUCTURE_SYSTEM_PROMPT = `You are a JSON formatter. You will receive a plain-text analysis report about a codebase feature and must convert it into a structured JSON object.

Return ONLY valid JSON — no markdown fences, no explanation text, nothing before or after the JSON object.

The JSON must match this exact structure:

{
  "query": "<the original user query>",
  "nodes": [
    {
      "id": "<short-unique-kebab-id>",
      "label": "<filename only, e.g. LoginPage.tsx>",
      "type": "<one of: entry | component | service | util | model | middleware>",
      "x": <number>,
      "y": <number>,
      "highlighted": <boolean — true if on the main critical path>,
      "description": "<1-2 sentences: what this file does>",
      "role": "<1 sentence: its role in this feature>",
      "snippet": "<8-15 lines of real code as a single string with \\n newlines>"
    }
  ],
  "edges": [
    {
      "from": "<source node id>",
      "to": "<target node id>",
      "highlighted": <boolean>,
      "label": "<short label: calls | imports | renders | POST /path>"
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

## Layout Rules for x/y coordinates
- Entry points start at x=160, y=80
- Each subsequent layer shifts right by ~220px
- Secondary nodes shift down ~180px from their primary counterpart
- Keep all nodes within a 900x500 bounding box

## Rules
- Include 4-8 nodes total
- Snippets must be real code from the report, not invented
- All node ids must be unique kebab-case strings
- Every edge "from" and "to" must reference a valid node id`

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

  let mcpClient: Awaited<ReturnType<typeof createMCPClient>> | null = null

  try {
    mcpClient = await createMCPClient({
      transport: {
        type: "http",
        url: "https://api.githubcopilot.com/mcp/",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    })

    const tools = await mcpClient.tools()

    // Phase 1: Explore the repo freely with MCP tools, produce a plain-text report
    const { text: explorationReport } = await generateText({
      model: openai("gpt-4o-mini"),
      tools,
      maxSteps: 10,
      maxOutputTokens: 4000,
      system: EXPLORE_SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `Repository: ${owner}/${name} (default branch: ${branch || "main"})

User query: "${query}"

Explore the repository and produce a detailed report about how this feature works. Limit yourself to the 6 most relevant files.`,
        },
      ],
    })

    if (!explorationReport || explorationReport.trim().length === 0) {
      return Response.json({ error: "Repository exploration produced no findings. The repo may be empty or inaccessible." }, { status: 502 })
    }

    // Phase 2: Structure the plain-text report into the typed QueryResult schema — no tools needed
    const { experimental_output } = await generateText({
      model: openai("gpt-4o-mini"),
      experimental_output: Output.object({ schema: queryResultSchema }),
      maxOutputTokens: 3000,
      system: STRUCTURE_SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `Original query: "${query}"

Here is the exploration report:

${explorationReport}

Convert this into the required JSON structure.`,
        },
      ],
    })

    if (!experimental_output) {
      return Response.json({ error: "Failed to structure the analysis output." }, { status: 502 })
    }

    // Normalize nullable edge labels to undefined for frontend compatibility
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
  } finally {
    await mcpClient?.close()
  }
}

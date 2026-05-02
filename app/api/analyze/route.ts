import { createMCPClient } from "@ai-sdk/mcp"
import { generateText, Output, stepCountIs } from "ai"
import { createOpenAI } from "@ai-sdk/openai"
import { queryResultSchema } from "@/lib/query-result-schema"

const SYSTEM_PROMPT = `You are WatchCode, an expert codebase analysis assistant. Your job is to take a user's natural language question about a feature and map out exactly how that feature works by exploring the real files in a GitHub repository.

## Your Process

1. **Explore the repo structure first** — call list_directory or get_file_contents on the root to understand the project layout (src/, app/, lib/, server/, etc.)
2. **Identify the most relevant files** — based on the query, determine which directories are likely to contain the feature (e.g. auth → /auth, /middleware, /services; payments → /checkout, /payment, /stripe)
3. **Read the actual file contents** — use get_file_contents on the 4-12 most relevant files. Read real code, not just filenames.
4. **Infer relationships from imports** — when you read a file, look at its import statements to discover which other files it depends on. Follow those imports to build the complete feature flow graph.
5. **Classify each file's role** — assign a NodeType based on file path and content:
   - "entry" → page files, route handlers, main entry points (pages/, routes/, app/)
   - "component" → UI components (components/, .tsx files with JSX)
   - "service" → service classes, API clients, business logic (services/, api/)
   - "util" → hooks, helpers, utilities (hooks/, utils/, lib/)
   - "model" → database models, schemas, types (models/, schema/, prisma/)
   - "middleware" → middleware, guards, interceptors (middleware/, guards/)

## Output Format

Return a valid JSON object matching this exact structure. DO NOT include markdown fences or extra text — return ONLY the JSON:

{
  "query": "<the original user query>",
  "nodes": [
    {
      "id": "<short-unique-id, e.g. login-page>",
      "label": "<filename, e.g. LoginPage.tsx>",
      "type": "<NodeType>",
      "x": <number — assign positions in a readable layout: space nodes ~220px apart horizontally, ~200px vertically>,
      "y": <number>,
      "highlighted": <true if this file is on the main critical path, false for supporting files>,
      "description": "<1-2 sentences: what this file does>",
      "role": "<1 sentence: its specific role in this feature>",
      "snippet": "<the most relevant 8-15 lines of real code from this file, formatted as a string with \\n newlines>"
    }
  ],
  "edges": [
    {
      "from": "<source node id>",
      "to": "<target node id>",
      "highlighted": <true if this edge is on the main critical path>,
      "label": "<short label like 'calls', 'imports', 'POST /auth/login', 'renders'>"
    }
  ],
  "explanation": [
    {
      "step": <number starting at 1>,
      "title": "<short action title>",
      "file": "<filename>",
      "description": "<2-3 sentences explaining what happens at this step and why>"
    }
  ]
}

## Layout Rules for x/y coordinates

Arrange nodes in a left-to-right flow that reflects the data/call flow:
- Entry points (pages, route handlers that receive the request) start at x=160, y=80
- Each subsequent layer shifts right by ~220px
- Secondary/supporting nodes shift down by ~180px from their primary counterpart
- Keep all nodes within a 900x500 bounding box

## Quality Rules

- Include 4-8 nodes (not more). Focus on the most important files only.
- Make snippets real code from the actual files you read — not invented code.
- Explanation steps should tell a clear story: user action → frontend → API → backend → data layer
- If you cannot find a relevant file, omit it rather than inventing a fake one.`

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

    const { experimental_output } = await generateText({
      model: openai("gpt-4o-mini"),
      tools,
      experimental_output: Output.object({ schema: queryResultSchema }),
      maxOutputTokens: 4000,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `Repository: ${owner}/${name} (default branch: ${branch || "main"})

User query: "${query}"

Explore the repository using the available GitHub tools to answer this question. Read the actual file contents, trace the imports, and build the feature flow graph as described in your instructions. Limit yourself to the 6 most relevant files only.`,
        },
      ],
      stopWhen: stepCountIs(10),
    })

    if (!experimental_output) {
      return Response.json({ error: "Analysis produced no output" }, { status: 502 })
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

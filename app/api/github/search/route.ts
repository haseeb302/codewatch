import { createMCPClient } from "@ai-sdk/mcp"
import { generateText } from "ai"

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const q = searchParams.get("q")?.trim()

  if (!q || q.length < 2) {
    return Response.json({ repos: [] })
  }

  const token = process.env.GITHUB_TOKEN
  if (!token) {
    return Response.json({ error: "GITHUB_TOKEN is not configured" }, { status: 500 })
  }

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

    const result = await generateText({
      model: "openai/gpt-4o-mini",
      tools,
      messages: [
        {
          role: "user",
          content: `Use the search_repositories tool to search for repositories matching "${q}". Limit to 8 results. Return a JSON array where each item has: fullName, description, stars (stargazers_count), language, defaultBranch (default_branch). Example: [{ "fullName": "owner/repo", "description": "...", "stars": 100, "language": "TypeScript", "defaultBranch": "main" }]`,
        },
      ],
      maxSteps: 3,
    })

    const text = result.text
    const jsonMatch = text.match(/\[[\s\S]*\]/)
    if (!jsonMatch) {
      return Response.json({ repos: [] })
    }

    const repos = JSON.parse(jsonMatch[0])

    return Response.json({
      repos: repos.slice(0, 8).map((r: Record<string, unknown>) => ({
        fullName: r.fullName,
        description: r.description || null,
        stars: r.stars || 0,
        language: r.language || null,
        branch: r.defaultBranch || "main",
      })),
    })
  } catch (err) {
    console.error("[search] Error:", err)
    return Response.json({ error: "Search failed" }, { status: 500 })
  } finally {
    await mcpClient?.close()
  }
}

import { createMCPClient } from "@ai-sdk/mcp"
import { generateText } from "ai"

export async function POST(req: Request) {
  const { owner, name } = await req.json()

  if (!owner || !name) {
    return Response.json({ error: "Missing owner or name" }, { status: 400 })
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
          content: `Use the get_repository tool to fetch information about the repository "${owner}/${name}". Return a JSON object with these exact fields: fullName, description, stars (stargazers_count), defaultBranch (default_branch), language. If the repo doesn't exist, return { "error": "not_found" }.`,
        },
      ],
      maxSteps: 3,
    })

    // Parse the text result to extract the JSON
    const text = result.text
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      return Response.json({ error: "Could not parse repository data" }, { status: 502 })
    }

    const data = JSON.parse(jsonMatch[0])

    if (data.error === "not_found") {
      return Response.json({ error: "Repository not found" }, { status: 404 })
    }

    return Response.json({
      owner,
      name,
      fullName: data.fullName || `${owner}/${name}`,
      description: data.description || null,
      stars: data.stars || 0,
      branch: data.defaultBranch || "main",
      language: data.language || null,
    })
  } catch (err) {
    console.error("[validate] Error:", err)
    return Response.json({ error: "Failed to validate repository" }, { status: 500 })
  } finally {
    await mcpClient?.close()
  }
}

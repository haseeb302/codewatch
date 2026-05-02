import { createOpenAI } from "@ai-sdk/openai"
import { generateText } from "ai"

export async function POST(req: Request) {
  const { owner, name, branch } = await req.json()

  if (!owner || !name) {
    return Response.json({ error: "owner and name are required" }, { status: 400 })
  }

  const githubToken = process.env.GITHUB_TOKEN
  const openaiKey = process.env.OPENAI_API_KEY

  if (!openaiKey) {
    return Response.json({ error: "OPENAI_API_KEY is not configured" }, { status: 500 })
  }

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "watchcode-app",
  }
  if (githubToken) headers["Authorization"] = `Bearer ${githubToken}`

  // Fetch README and top-level file tree in parallel
  const defaultBranch = branch || "main"
  const [readmeRes, treeRes] = await Promise.all([
    fetch(`https://api.github.com/repos/${owner}/${name}/readme`, { headers }),
    fetch(`https://api.github.com/repos/${owner}/${name}/git/trees/${defaultBranch}?recursive=0`, { headers }),
  ])

  let readmeText = ""
  if (readmeRes.ok) {
    const readmeData = await readmeRes.json()
    if (readmeData.content) {
      readmeText = Buffer.from(readmeData.content, "base64").toString("utf-8").slice(0, 1500)
    }
  }

  let fileList = ""
  if (treeRes.ok) {
    const treeData = await treeRes.json()
    fileList = (treeData.tree as Array<{ path: string; type: string }>)
      .map((f) => f.path)
      .join("\n")
      .slice(0, 1000)
  }

  const openai = createOpenAI({ apiKey: openaiKey })

  const { text } = await generateText({
    model: openai("gpt-4o-mini"),
    maxOutputTokens: 300,
    messages: [
      {
        role: "system",
        content: `You are a code exploration assistant for WatchCode. Given information about a GitHub repository, generate exactly 3 short, specific, natural-language questions a developer would want to ask about how that codebase works. 

Rules:
- Each question must start with "How does" or "How is" or "How are"
- Each question must be specific to this particular repo, not generic
- Keep each question under 60 characters
- Return ONLY a JSON array of 3 strings, nothing else. Example: ["How does auth work?", "How are routes handled?", "How is state managed?"]`,
      },
      {
        role: "user",
        content: `Repository: ${owner}/${name}

Top-level files:
${fileList || "(unavailable)"}

README (first 1500 chars):
${readmeText || "(unavailable)"}

Generate 3 specific questions for this repo.`,
      },
    ],
  })

  try {
    const suggestions = JSON.parse(text.trim())
    if (Array.isArray(suggestions) && suggestions.length === 3) {
      return Response.json({ suggestions })
    }
    throw new Error("Invalid shape")
  } catch {
    // Fallback: extract quoted strings from the response
    const matches = text.match(/"([^"]+)"/g)?.map((s) => s.replace(/"/g, "")) ?? []
    const suggestions = matches.slice(0, 3)
    if (suggestions.length === 3) return Response.json({ suggestions })
    return Response.json({ suggestions: [] })
  }
}

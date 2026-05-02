import { generateText, Output } from "ai"
import { createOpenAI } from "@ai-sdk/openai"
import { z } from "zod"

const issueSchema = z.object({
  severity: z.enum(["critical", "warning", "suggestion"]),
  title: z.string(),
  description: z.string(),
  file: z.string().nullable().describe("The file this issue belongs to, or null if general"),
  line: z.string().nullable().describe("The specific line or lines from the code this refers to, or null if general"),
})

const reviewSchema = z.object({
  summary: z.string().describe("One sentence overall assessment of the code quality"),
  score: z.number().min(0).max(100).describe("Code quality score out of 100"),
  issues: z.array(issueSchema).describe("List of issues found, max 8"),
  positives: z.array(z.string()).describe("Things done well, max 4"),
})

export type ReviewIssue = z.infer<typeof issueSchema>
export type ReviewResult = z.infer<typeof reviewSchema>

async function githubFetch(url: string, token?: string) {
  const headers: Record<string, string> = { Accept: "application/vnd.github+json" }
  if (token) headers["Authorization"] = `Bearer ${token}`
  const res = await fetch(url, { headers })
  if (!res.ok) return null
  return res.json()
}

async function fetchFileContent(owner: string, repo: string, filePath: string, branch: string, token?: string): Promise<string | null> {
  try {
    const data = await githubFetch(
      `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}?ref=${branch}`,
      token
    )
    if (!data?.content) return null
    const content = Buffer.from(data.content, "base64").toString("utf-8")
    // Keep up to 400 lines for review — more context = better review
    return content.split("\n").slice(0, 400).join("\n")
  } catch {
    return null
  }
}

const SINGLE_FILE_PROMPT = `You are a senior engineer performing a thorough code review. You are given the FULL file content (up to 400 lines) of a real file from a GitHub repository.

Your review must:
- Give a one-sentence overall summary assessing code quality honestly
- Give a quality score from 0–100
- Find up to 5 specific, actionable issues (critical/warning/suggestion). Each issue must:
  - Have a clear title naming the problem
  - Have a description explaining WHY it is a problem and HOW to fix it
  - Reference the exact line(s) of code from the file that contain the problem
  - Include the file name
- Identify up to 3 genuine positives with specific references to what was done well

Do not be generic. Reference actual function names, variable names, patterns, and line content from the provided code.`

const FEATURE_REVIEW_PROMPT = `You are a senior engineer performing a holistic feature-level code review. You are given the FULL content of multiple files that implement a single feature in a GitHub repository.

Your review must analyze ALL files together as a cohesive system and:
- Give a one-sentence overall summary assessing the feature's code quality honestly
- Give an aggregate quality score from 0–100 reflecting the feature as a whole
- Find up to 8 cross-cutting issues (critical bugs, architectural problems, missing error handling, security gaps, code duplication, inconsistency between files). Each issue must:
  - Have a clear title naming the specific problem
  - Have a description explaining WHY it is a problem across the feature and HOW to fix it
  - Reference the exact file and the relevant line(s) of code
- Identify up to 4 genuine positives about the feature's architecture or implementation

Think deeply about: consistency across files, separation of concerns, error handling coverage at every layer, security (input validation, auth checks, secret handling), performance (N+1 queries, unnecessary re-renders), and duplication or divergent patterns.`

export async function POST(req: Request) {
  try {
    const { filePath, snippet, fileRole, repoContext, files, owner, repo, branch } = await req.json()

    const isFeatureReview = Array.isArray(files) && files.length > 0
    const token = process.env.GITHUB_TOKEN
    const openaiKey = process.env.OPENAI_API_KEY

    if (!openaiKey) {
      return Response.json({ error: "OPENAI_API_KEY is not configured" }, { status: 500 })
    }

    if (!isFeatureReview && !filePath) {
      return Response.json({ error: "Provide filePath for single-file review or files[] for feature review" }, { status: 400 })
    }

    const openai = createOpenAI({ apiKey: openaiKey })

    let userContent: string

    if (isFeatureReview) {
      // Fetch full content for every file in the feature
      const enrichedFiles = await Promise.all(
        files.map(async (f: { label: string; role: string; snippet: string }) => {
          let fullContent: string | null = null
          if (owner && repo && branch) {
            fullContent = await fetchFileContent(owner, repo, f.label, branch, token)
          }
          // Fall back to snippet if fetch fails
          const content = fullContent ?? f.snippet ?? "(content unavailable)"
          return { label: f.label, role: f.role, content }
        })
      )

      userContent = `Repository: ${repoContext || "unknown"}

Feature files (${enrichedFiles.length} files — full contents provided):
${enrichedFiles.map((f) =>
  `\n--- FILE: ${f.label} ---\nRole: ${f.role || "unknown"}\n\`\`\`\n${f.content}\n\`\`\``
).join("\n")}

Review the entire feature holistically and return structured cross-file feedback.`
    } else {
      // Single-file review — fetch full content if repo info provided, else use snippet
      let fullContent: string | null = null
      if (owner && repo && branch) {
        fullContent = await fetchFileContent(owner, repo, filePath, branch, token)
      }
      const content = fullContent ?? snippet ?? "(content unavailable)"

      userContent = `File: ${filePath}
Role in codebase: ${fileRole || "unknown"}
Repository: ${repoContext || "unknown"}

Full file content:
\`\`\`
${content}
\`\`\`

Review this code and return structured feedback.`
    }

    const { experimental_output } = await generateText({
      model: openai("gpt-4o-mini"),
      maxOutputTokens: 3000,
      experimental_output: Output.object({ schema: reviewSchema }),
      system: isFeatureReview ? FEATURE_REVIEW_PROMPT : SINGLE_FILE_PROMPT,
      messages: [{ role: "user", content: userContent }],
    })

    if (!experimental_output) {
      return Response.json({ error: "Review generation failed" }, { status: 502 })
    }

    return Response.json(experimental_output)
  } catch (err) {
    console.error("[review] Error:", err)
    return Response.json(
      { error: err instanceof Error ? err.message : "Review failed" },
      { status: 500 }
    )
  }
}

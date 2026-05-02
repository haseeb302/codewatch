import { generateText, Output } from "ai"
import { createOpenAI } from "@ai-sdk/openai"
import { z } from "zod"

const issueSchema = z.object({
  severity: z.enum(["critical", "warning", "suggestion"]),
  title: z.string(),
  description: z.string(),
  file: z.string().nullable().describe("The file this issue belongs to, or null if general"),
  line: z.string().nullable().describe("The specific line or lines from the snippet this refers to, or null if general"),
})

const reviewSchema = z.object({
  summary: z.string().describe("One sentence overall assessment of the code quality"),
  score: z.number().min(0).max(100).describe("Code quality score out of 100"),
  issues: z.array(issueSchema).describe("List of issues found, max 8"),
  positives: z.array(z.string()).describe("Things done well, max 4"),
})

export type ReviewIssue = z.infer<typeof issueSchema>
export type ReviewResult = z.infer<typeof reviewSchema>

const SINGLE_FILE_PROMPT = `You are an expert code reviewer. Analyze the provided code snippet and return a structured review with:
- A one-sentence overall summary
- A quality score from 0–100
- Up to 5 specific issues (critical/warning/suggestion), each with a title, description, the file name, and the exact line from the snippet it refers to
- Up to 3 positives about the code
Be concise, actionable, and reference real lines from the snippet.`

const FEATURE_REVIEW_PROMPT = `You are an expert code reviewer performing a holistic feature-level code review across multiple files.
Analyze ALL the provided files together as a feature and return:
- A one-sentence overall summary of the entire feature's code quality
- An aggregate quality score from 0–100
- Up to 8 cross-cutting issues across all files (critical bugs, architectural problems, missing patterns, security gaps, suggestions). Each issue MUST specify which file it belongs to and the relevant line if possible
- Up to 4 things done well across the feature as a whole
Think about: consistency across files, separation of concerns, error handling coverage, security, performance, and code duplication.`

export async function POST(req: Request) {
  try {
    const { filePath, snippet, fileRole, repoContext, files } = await req.json()

    const isFeatureReview = Array.isArray(files) && files.length > 0

    if (!isFeatureReview && (!filePath || !snippet)) {
      return Response.json({ error: "Either provide filePath+snippet for single-file review, or files[] for feature review" }, { status: 400 })
    }

    const openaiKey = process.env.OPENAI_API_KEY
    if (!openaiKey) {
      return Response.json({ error: "OPENAI_API_KEY is not configured" }, { status: 500 })
    }

    const openai = createOpenAI({ apiKey: openaiKey })

    const userContent = isFeatureReview
      ? `Repository context: ${repoContext || "unknown"}

Feature files to review (${files.length} files):
${files.map((f: { label: string; role: string; snippet: string }) =>
  `\n--- FILE: ${f.label} ---\nRole: ${f.role || "unknown"}\n\`\`\`\n${f.snippet}\n\`\`\``
).join("\n")}

Review the entire feature holistically and return structured cross-file feedback.`
      : `File: ${filePath}
Role in codebase: ${fileRole || "unknown"}
Repository context: ${repoContext || "unknown"}

Code snippet:
\`\`\`
${snippet}
\`\`\`

Review this code and return structured feedback.`

    const { experimental_output } = await generateText({
      model: openai("gpt-4o-mini"),
      maxOutputTokens: 2000,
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

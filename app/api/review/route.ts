import { generateText, Output } from "ai"
import { createOpenAI } from "@ai-sdk/openai"
import { z } from "zod"

const reviewSchema = z.object({
  summary: z.string().describe("One sentence overall assessment of the file quality"),
  score: z.number().min(0).max(100).describe("Code quality score out of 100"),
  issues: z.array(z.object({
    severity: z.enum(["critical", "warning", "suggestion"]),
    title: z.string(),
    description: z.string(),
    line: z.string().nullable().describe("The specific line or lines from the snippet this refers to, or null if general"),
  })).describe("List of issues found, max 5"),
  positives: z.array(z.string()).describe("Things done well in this file, max 3"),
})

export type ReviewResult = z.infer<typeof reviewSchema>

const REVIEW_SYSTEM_PROMPT = `You are an expert code reviewer. Analyze the provided code snippet and file context.
Return a structured review with:
- A one-sentence overall summary
- A quality score from 0-100
- Up to 5 specific issues (critical bugs, warnings, or suggestions), each with a title, description, and the exact line from the snippet it refers to (or null if general)
- Up to 3 positives about the code

Be concise and actionable. Reference real lines from the snippet. Focus on real problems, not nitpicks.`

export async function POST(req: Request) {
  try {
    const { filePath, snippet, fileRole, repoContext } = await req.json()

    if (!filePath || !snippet) {
      return Response.json({ error: "filePath and snippet are required" }, { status: 400 })
    }

    const openaiKey = process.env.OPENAI_API_KEY
    if (!openaiKey) {
      return Response.json({ error: "OPENAI_API_KEY is not configured" }, { status: 500 })
    }

    const openai = createOpenAI({ apiKey: openaiKey })

    const { experimental_output } = await generateText({
      model: openai("gpt-4o-mini"),
      maxOutputTokens: 1500,
      experimental_output: Output.object({ schema: reviewSchema }),
      system: REVIEW_SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `File: ${filePath}
Role in codebase: ${fileRole || "unknown"}
Repository context: ${repoContext || "unknown"}

Code snippet:
\`\`\`
${snippet}
\`\`\`

Review this code and return structured feedback.`,
        },
      ],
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

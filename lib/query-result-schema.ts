import { z } from "zod"

const nodeTypeSchema = z.enum(["entry", "service", "middleware", "util", "model", "component"])

export const queryResultSchema = z.object({
  query: z.string(),
  nodes: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      type: nodeTypeSchema,
      x: z.number(),
      y: z.number(),
      highlighted: z.boolean(),
      description: z.string(),
      role: z.string(),
      snippet: z.string(),
    })
  ),
  edges: z.array(
    z.object({
      from: z.string(),
      to: z.string(),
      highlighted: z.boolean(),
      label: z.string().nullable(),
    })
  ),
  explanation: z.array(
    z.object({
      step: z.number(),
      title: z.string(),
      file: z.string(),
      description: z.string(),
    })
  ),
})

export type QueryResultOutput = z.infer<typeof queryResultSchema>

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const q = searchParams.get("q")?.trim()

  if (!q || q.length < 2) {
    return Response.json({ repos: [] })
  }

  const token = process.env.GITHUB_TOKEN
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  }
  if (token) headers["Authorization"] = `Bearer ${token}`

  try {
    const res = await fetch(
      `https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&sort=stars&order=desc&per_page=8`,
      { headers }
    )

    if (!res.ok) {
      return Response.json({ error: "GitHub search failed" }, { status: res.status })
    }

    const data = await res.json()

    const repos = (data.items ?? []).map((r: Record<string, unknown>) => ({
      fullName: r.full_name,
      description: (r.description as string) ?? null,
      stars: (r.stargazers_count as number) ?? 0,
      language: (r.language as string) ?? null,
      branch: (r.default_branch as string) ?? "main",
    }))

    return Response.json({ repos })
  } catch (err) {
    console.error("[search] Error:", err)
    return Response.json({ error: "Search failed" }, { status: 500 })
  }
}

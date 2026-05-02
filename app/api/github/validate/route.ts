export async function POST(req: Request) {
  const { owner, name } = await req.json()

  if (!owner || !name) {
    return Response.json({ error: "Missing owner or name" }, { status: 400 })
  }

  const token = process.env.GITHUB_TOKEN
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  }
  if (token) headers["Authorization"] = `Bearer ${token}`

  try {
    const res = await fetch(`https://api.github.com/repos/${owner}/${name}`, { headers })

    if (res.status === 404) {
      return Response.json({ error: "Repository not found" }, { status: 404 })
    }
    if (!res.ok) {
      return Response.json({ error: "GitHub API error" }, { status: res.status })
    }

    const data = await res.json()

    return Response.json({
      owner,
      name,
      fullName: data.full_name,
      description: data.description ?? null,
      stars: data.stargazers_count ?? 0,
      branch: data.default_branch ?? "main",
      language: data.language ?? null,
    })
  } catch (err) {
    console.error("[validate] Error:", err)
    return Response.json({ error: "Failed to validate repository" }, { status: 500 })
  }
}

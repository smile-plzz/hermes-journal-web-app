const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || ''

/** GET from the GitHub API; `raw` returns file contents as text. */
export async function gh(url, { raw = false } = {}) {
  const res = await fetch(url.startsWith('http') ? url : `https://api.github.com${url}`, {
    headers: {
      Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'hermes-journal-learning-hub',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  })
  if (res.status === 409) return [] // empty repository
  if (!res.ok) throw new Error(`GitHub ${res.status} for ${url}: ${(await res.text()).slice(0, 300)}`)
  return raw ? res.text() : res.json()
}

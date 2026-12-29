#!/usr/bin/env node
/**
 * collect-git-activity.mjs
 *
 * Gathers every commit pushed to the owner's PUBLIC GitHub repositories
 * since the last learning entry, with diffs, and writes it to a JSON file
 * for write-learning-entry.mjs to read.
 *
 * Only public repos are read: everything learned here is published publicly.
 *
 * Usage:
 *   node scripts/collect-git-activity.mjs [--owner smile-plzz] [--since ISO] [--out .activity.json]
 *
 * Env:
 *   GITHUB_TOKEN (or GH_TOKEN) — optional for public data, raises rate limits.
 *   GITHUB_REPOSITORY — "owner/repo" of this journal; its own commits are skipped.
 */

import fs from 'node:fs'
import path from 'node:path'
import { lastLearningRun } from './lib/knowledge.mjs'

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => {
    if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1]])
    return acc
  }, []),
)

const selfRepo = process.env.GITHUB_REPOSITORY || 'smile-plzz/hermes-journal-web-app'
const owner = args.owner || selfRepo.split('/')[0]
const outFile = path.resolve(args.out || '.activity.json')
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || ''

// Window: since the last learning entry was generated, else 24h ago.
// A small overlap is fine because commits are de-duplicated by SHA.
const until = new Date()
const since = args.since
  ? new Date(args.since)
  : lastLearningRun() ?? new Date(until.getTime() - 24 * 3600 * 1000)

// Budgets keep the prompt to a sane size. When a diff is cut, the cut is
// recorded explicitly so the writer knows it saw only part of it.
const MAX_COMMITS_PER_REPO = 40
const MAX_PATCH_CHARS_PER_FILE = 6000
const MAX_PATCH_CHARS_TOTAL = 350_000
const SKIP_FILE = /(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|.*\.min\.(js|css)|.*\.map)$|\.(png|jpe?g|gif|webp|ico|pdf|zip|mp4|mp3|woff2?|ttf|apk|exe|dll)$/i

async function gh(url) {
  const res = await fetch(url.startsWith('http') ? url : `https://api.github.com${url}`, {
    headers: {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'hermes-journal-learning-hub',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  })
  if (res.status === 409) return [] // empty repository
  if (!res.ok) throw new Error(`GitHub ${res.status} for ${url}: ${await res.text()}`)
  return res.json()
}

async function listPublicRepos() {
  const repos = []
  for (let page = 1; ; page++) {
    const batch = await gh(`/users/${owner}/repos?type=owner&sort=pushed&per_page=100&page=${page}`)
    repos.push(...batch)
    if (batch.length < 100) break
    // Sorted by push time: stop paging once we're past the window.
    if (new Date(batch[batch.length - 1].pushed_at) < since) break
  }
  return repos.filter(r => !r.private && !r.fork && !r.archived && new Date(r.pushed_at) >= since)
}

let patchBudget = MAX_PATCH_CHARS_TOTAL

// Commits that only refresh generated files or lockfiles carry no news.
const GENERATED_FILE = /(^|\/)(generated\/|package-lock\.json$|yarn\.lock$|pnpm-lock\.yaml$)/i

async function releasesInWindow(repo) {
  const list = await gh(`/repos/${repo.full_name}/releases?per_page=20`)
  return list
    .filter(r => !r.draft && new Date(r.published_at) >= since && new Date(r.published_at) <= until)
    .map(r => ({ tag: r.tag_name, name: r.name, url: r.html_url }))
}

async function collectRepo(repo) {
  const list = await gh(
    `/repos/${repo.full_name}/commits?since=${since.toISOString()}&until=${until.toISOString()}&per_page=${MAX_COMMITS_PER_REPO}`,
  )
  const commits = []
  for (const c of list) {
    const msg = c.commit.message
    if (repo.full_name === selfRepo && /^journal: |^learn: /.test(msg)) continue // our own output
    const detail = await gh(`/repos/${repo.full_name}/commits/${c.sha}`)
    const changed = detail.files || []
    if (changed.length && changed.every(f => GENERATED_FILE.test(f.filename))) continue
    const files = changed.map(f => {
      const base = { path: f.filename, status: f.status, additions: f.additions, deletions: f.deletions }
      if (SKIP_FILE.test(f.filename) || !f.patch) return { ...base, patch: null, note: 'diff not included (binary, generated or lockfile)' }
      let patch = f.patch
      let note
      if (patch.length > MAX_PATCH_CHARS_PER_FILE) {
        patch = patch.slice(0, MAX_PATCH_CHARS_PER_FILE)
        note = `diff truncated: showing first ${MAX_PATCH_CHARS_PER_FILE} of ${f.patch.length} chars`
      }
      if (patchBudget <= 0) return { ...base, patch: null, note: 'diff omitted: daily size budget reached' }
      patchBudget -= patch.length
      return { ...base, patch, ...(note ? { note } : {}) }
    })
    commits.push({
      sha: c.sha,
      url: c.html_url,
      author: c.commit.author?.name,
      date: c.commit.author?.date,
      message: msg,
      stats: detail.stats,
      files,
    })
  }
  return {
    repo: repo.full_name,
    url: repo.html_url,
    description: repo.description,
    language: repo.language,
    topics: repo.topics || [],
    isNew: new Date(repo.created_at) >= since,
    releases: await releasesInWindow(repo),
    truncatedCommitList: list.length >= MAX_COMMITS_PER_REPO,
    commits,
  }
}

const repos = await listPublicRepos()
const activity = []
for (const r of repos) {
  const a = await collectRepo(r)
  if (a.commits.length || a.releases.length) activity.push(a)
}

const result = {
  owner,
  window: { since: since.toISOString(), until: until.toISOString() },
  repoCount: activity.length,
  commitCount: activity.reduce((n, a) => n + a.commits.length, 0),
  repos: activity,
}
fs.writeFileSync(outFile, JSON.stringify(result, null, 2))
console.log(`Collected ${result.commitCount} commits across ${result.repoCount} public repos (${result.window.since} → ${result.window.until})`)

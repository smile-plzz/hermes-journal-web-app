#!/usr/bin/env node
/**
 * One-off: finds releases published inside each past post's window and writes
 * them to content/milestones.json, so old posts stay untouched.
 * New posts record `releases` in their own frontmatter.
 */
import fs from 'node:fs'
import path from 'node:path'
import { loadEntries } from './lib/knowledge.mjs'
import { projectName } from '../lib/projects.mjs'

const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || ''
const cache = new Map()

async function releasesOf(repo) {
  if (!cache.has(repo)) {
    const res = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=100`, {
      headers: { Accept: 'application/vnd.github+json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    })
    if (!res.ok && res.status !== 404) throw new Error(`GitHub ${res.status} for ${repo}`)
    cache.set(repo, res.ok ? (await res.json()).filter(r => !r.draft) : [])
  }
  return cache.get(repo)
}

const out = {}
for (const { slug, data } of loadEntries().reverse()) {
  if (!data.window || !data.repos) continue
  const since = new Date(data.window.since)
  const until = new Date(data.window.until)
  const found = []
  for (const repo of data.repos) {
    for (const r of await releasesOf(repo)) {
      const at = new Date(r.published_at)
      if (at >= since && at < until) found.push(`${projectName(repo)} ${r.tag_name}`)
    }
  }
  if (found.length) out[slug] = found
}
fs.writeFileSync(path.resolve('content', 'milestones.json'), JSON.stringify(out, null, 2) + '\n')
console.log(`Milestones for ${Object.keys(out).length} posts`)

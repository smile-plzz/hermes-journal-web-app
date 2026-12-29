/**
 * check.mjs — what code can verify about a page a model wrote.
 * Returns a list of problems, empty when the page may be published.
 */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'

const FILE_NAME = /^[\w@.()[\]-]+\.(?:kts?|cs|xaml|csproj|tsx?|m?jsx?|cjs|py|md|json|ya?ml|css|html|sql|xml|gradle|properties|sh|ps1|toml|csv|sqlite)$/
const squeeze = s => s.replace(/\s+/g, ' ').trim()

/** File names and paths quoted in backticks. */
export const citedFiles = markdown =>
  [...new Set([...markdown.replace(/```[\s\S]*?```/g, '').matchAll(/`([^`\s]+)`/g)]
    .map(m => m[1].replace(/:\d+(-\d+)?$/, ''))
    .filter(t => FILE_NAME.test(t.split('/').pop()) && !/[*{}<>]/.test(t)))]

/**
 * material: all text the model was given. files: every real path it may name.
 */
export function checkPage(markdown, { material, files, minWords = 0, maxWords = Infinity, needsCode = false }) {
  const problems = []

  const linked = [...markdown.matchAll(/\]\(([^)\s]+)\)/g)].map(m => m[1])
  const bare = (markdown.match(/https?:\/\/[^\s)\]>`"']+/g) ?? []).map(u => u.replace(/[.,;:]+$/, ''))
  for (const url of new Set([...linked, ...bare])) {
    if (!material.includes(url)) problems.push(`Link is not in the material: ${url}`)
  }
  for (const file of citedFiles(markdown)) {
    if (!files.some(f => f === file || f.endsWith(`/${file}`)) && !material.includes(file)) problems.push(`File does not exist: ${file}`)
  }

  const source = squeeze(material.split('\n').map(l => l.replace(/^[+-]/, '')).join('\n'))
  const code = [...markdown.matchAll(/```[^\n]*\n([\s\S]*?)```/g)]
    .flatMap(m => m[1].split('\n'))
    .map(l => squeeze(l.replace(/^[+-]/, '')))
    .filter(l => l.length > 8 && !/^(\/\/|#|\/\*|\*|<!--|--)|\.\.\.|…/.test(l))
  const invented = code.filter(l => !source.includes(l))
  if (invented.length > code.length * 0.2) problems.push(`Code is not copied from the material: ${invented.slice(0, 3).join(' | ')}`)

  if (needsCode && !code.length) problems.push('Has no code excerpt: copy a short one from the material into a fenced block')

  const words = markdown.split(/\s+/).length
  if (words < minWords) problems.push(`Too short: ${words} words, at least ${minWords} needed`)
  if (words > maxWords) problems.push(`Too long: ${words} words, at most ${maxWords} allowed`)
  return problems
}

/** Same scan the workflow runs before publishing, so one page can't block a whole run. */
export function scanProblems(markdown) {
  const tmp = '.page-to-scan.md'
  fs.writeFileSync(tmp, markdown)
  const { status } = spawnSync('node', ['scripts/secret-scan.js', tmp])
  fs.rmSync(tmp)
  return status === 0 ? [] : ['Contains something that looks like a credential, such as a long random-looking string']
}

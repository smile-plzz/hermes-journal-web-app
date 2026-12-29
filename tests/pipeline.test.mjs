import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { dayEnd, journalDay } from '../scripts/lib/day.mjs'
import { keepPublished } from '../scripts/lib/context.mjs'
import { checkPage } from '../scripts/lib/check.mjs'
import { TOPIC_SLUGS, topicsOf } from '../lib/topics.mjs'
import { rankGemini } from '../scripts/lib/model.mjs'

test('late-night work belongs to the evening it started in', () => {
  assert.equal(journalDay('2026-12-29T20:59:00Z'), '2026-12-29') // 02:59 in Dhaka, Dec 30
  assert.equal(journalDay('2026-12-29T21:00:00Z'), '2026-12-30') // 03:00 in Dhaka, Dec 30
  assert.equal(dayEnd('2026-12-29T12:00:00Z').toISOString(), '2026-12-29T21:00:00.000Z')
  assert.equal(dayEnd('2026-12-29T21:00:00Z').toISOString(), '2026-12-30T21:00:00.000Z')
})

test('an updated post keeps what was already reported', () => {
  const before = 'Lead on [repo](https://x.test/repo).\n\nFixed [a](https://x.test/commit/a).\n\nAlso [b](https://x.test/commit/b).'
  assert.equal(keepPublished(before, 'New [a](https://x.test/commit/a) and [b](https://x.test/commit/b).'), 'New [a](https://x.test/commit/a) and [b](https://x.test/commit/b).')
  assert.match(keepPublished(before, 'Only [a](https://x.test/commit/a).'), /## Also today\n\nAlso \[b\]/)
  assert.doesNotMatch(keepPublished(before.replaceAll('\n', '\r\n'), 'Only [a](https://x.test/commit/a).'), /Lead/)
  assert.equal(keepPublished('', 'New.'), 'New.')
})

test('Flash comes first and Flash-Lite is kept apart', () => {
  const m = id => ({ name: `models/${id}`, supportedActions: ['generateContent'] })
  assert.deepEqual(rankGemini(['gemini-2.5-pro', 'gemini-3.5-flash-lite', 'gemini-3.7-flash', 'gemini-3.8-flash', 'gemini-3.8-flash-tts'].map(m)),
    { flash: ['gemini-3.8-flash', 'gemini-3.7-flash'], lite: ['gemini-3.5-flash-lite'] })
})

test('secret scan lets reviewed paths and commit IDs through, and nothing else', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'scan-'))
  const script = path.resolve('scripts/secret-scan.js')
  const sha = '7ade5e6f0c1d2b3a4958677685940312af9b8c7d'
  const file = 'app/src/main/java/com/nowshowing/tv/ui/components/FocusKey.kt'
  const passes = text => spawnSync('node', [script, '--diff', `+${text}`], { cwd: dir }).status === 0
  assert.equal(passes(`commit ${sha}`), false)
  assert.equal(passes(`see ${file}`), false)
  fs.writeFileSync(path.join(dir, '.scan-allow.json'), JSON.stringify([sha, file]))
  assert.equal(passes(`commit ${sha} in ${file}`), true)
  assert.equal(passes('commit 8bde5e6f0c1d2b3a4958677685940312af9b8c7d'), false)
  assert.equal(passes(`token ghp_${'aB3'.repeat(12)}`), false)
  assert.equal(passes(`MTk4NjIyNDgzNDcxOTI1MjQ4.${'Cl2FMQ'}.${'aB3dE'.repeat(6)}`), false)
  fs.rmSync(dir, { recursive: true })
})

test('a page is rejected for made-up links, files or code', () => {
  const given = { material: 'See https://x.test/pull/1\n+  const limit = map.size\n', files: ['src/app/Map.kt'] }
  const ok = 'In `app/Map.kt`, [PR](https://x.test/pull/1):\n\n```kotlin\nconst limit = map.size\n```\n'
  assert.deepEqual(checkPage(ok, given), [])
  assert.match(checkPage(ok.replace('pull/1', 'pull/2'), given).join(), /Link/)
  assert.match(checkPage(ok.replace('Map.kt', 'Nope.kt'), given).join(), /File/)
  assert.match(checkPage(ok.replace('map.size', 'invented()'), given).join(), /Code/)
  assert.match(checkPage(`${ok} https://made.up/x.`, given).join(), /Link/)
  assert.match(checkPage('Words only.', { ...given, needsCode: true }).join(), /no code/)
  assert.match(checkPage(ok, { ...given, minWords: 300 }).join(), /Too short/)
})

test('lessons from before topics existed are seeded with ones that do', () => {
  const seed = JSON.parse(fs.readFileSync('content/lessons/topics-seed.json', 'utf-8'))
  for (const id of Object.keys(seed)) assert.ok(topicsOf({ id }).length && topicsOf({ id }).every(x => TOPIC_SLUGS.includes(x)), id)
})

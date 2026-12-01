#!/usr/bin/env node
// Rebuilds LESSONS.md, public/lessons.json, public/llms*.txt and public/feed.xml
// from content/lessons/lessons.json and the journal entries.
import { buildOutputs } from './lib/knowledge.mjs'
const r = buildOutputs()
console.log(`Built knowledge outputs: ${r.lessons} lessons, ${r.posts} learning posts`)

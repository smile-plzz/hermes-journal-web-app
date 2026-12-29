/**
 * Commit IDs and file paths seen while reviewing public commits. They look like
 * tokens to the secret scan, so it is told which ones are known.
 */
import fs from 'node:fs'
import path from 'node:path'

const FILE = path.resolve('.scan-allow.json')

export function allowInScan(values) {
  const known = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf-8')) : []
  fs.writeFileSync(FILE, JSON.stringify([...new Set([...known, ...values])]))
}

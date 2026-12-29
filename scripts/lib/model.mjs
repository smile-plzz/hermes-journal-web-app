/**
 * model.mjs — one place for every model call.
 *
 * Gemini's free tier allows few requests a day, so each run has a request
 * budget (retries included) shared by all its steps through a small file.
 * Calls are spaced a minute apart because the token quota is per minute.
 *
 * Provider: Gemini when GEMINI_API_KEY is set, else Claude (ANTHROPIC_API_KEY).
 * LEARNING_MODEL overrides the model.
 */
import fs from 'node:fs'
import path from 'node:path'
import { z } from 'zod'

const USAGE_FILE = path.resolve('.model-usage.json')
const BUDGET = Number(process.env.MODEL_REQUEST_BUDGET) || 8
const SPACING_MS = 65_000
const MINUTE = 60_000

export class ModelUnavailable extends Error {}

const usage = () => (fs.existsSync(USAGE_FILE) ? JSON.parse(fs.readFileSync(USAGE_FILE, 'utf-8')) : { requests: 0, last: 0, spent: [] })
const save = u => fs.writeFileSync(USAGE_FILE, JSON.stringify(u))
const sleep = ms => new Promise(r => setTimeout(r, ms))

export const requestsLeft = () => BUDGET - usage().requests

async function takeRequest() {
  const u = usage()
  if (u.requests >= BUDGET) throw new ModelUnavailable(`Request budget of ${BUDGET} used up for this run`)
  await sleep(Math.max(0, u.last + SPACING_MS - Date.now()))
  save({ ...u, requests: u.requests + 1, last: Date.now() })
}

/** Newest Flash models first; Flash-Lite kept apart as the last resort. */
export function rankGemini(models) {
  const ids = models
    .filter(m => (m.supportedActions || []).includes('generateContent'))
    .map(m => (m.name || '').replace(/^models\//, ''))
    .filter(id => /^gemini-\d/.test(id) && !/image|tts|live|audio|embed|transcribe|customtools|robotics|computer|thinking-exp|-\d{3}$/.test(id))
  const version = id => parseFloat(id.match(/^gemini-(\d+(?:\.\d+)?)/)[1])
  const rank = (a, b) => version(b) - version(a) || /preview|exp/.test(a) - /preview|exp/.test(b)
  return {
    flash: ids.filter(id => /-flash(?!-lite)/.test(id)).sort(rank).slice(0, 2),
    lite: ids.filter(id => /-flash-lite/.test(id)).sort(rank).slice(0, 1),
  }
}

let geminiModels
async function askGemini({ system, user, schema, patient }) {
  const { GoogleGenAI, ApiError } = await import('@google/genai')
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY, httpOptions: { timeout: 14 * MINUTE } }) // slow answers of 12 minutes happen
  if (!geminiModels) {
    const listed = []
    for await (const m of await ai.models.list()) listed.push(m)
    geminiModels = process.env.LEARNING_MODEL ? { flash: [process.env.LEARNING_MODEL], lite: [] } : rankGemini(listed)
    console.log(`Gemini models: ${[...geminiModels.flash, ...geminiModels.lite].join(', ') || 'none'}`)
  }
  const { flash: [first, second = first], lite } = geminiModels
  if (!first) throw new ModelUnavailable('No usable Gemini Flash model for this key')

  // The day's post is worth waiting about half an hour for; the rest can wait for the next run.
  const plan = patient
    ? [[first, 0], [first, 2], [second, 8], [first, 18], ...lite.map(m => [m, 0])]
    : [[first, 0], [second, 3], [first, 12]]

  let lastError
  for (const [model, waitMinutes] of plan) {
    if (usage().spent.includes(model)) continue
    if (lastError && waitMinutes) {
      console.log(`Waiting ${waitMinutes} min before trying ${model}`)
      await sleep(waitMinutes * MINUTE)
    }
    await takeRequest()
    try {
      const res = await ai.models.generateContent({
        model,
        contents: user,
        config: {
          systemInstruction: system,
          responseMimeType: 'application/json',
          responseJsonSchema: z.toJSONSchema(schema),
          maxOutputTokens: 32000,
        },
      })
      const finish = res.candidates?.[0]?.finishReason
      if (!res.text) throw new Error(`no text (finishReason=${finish}, block=${res.promptFeedback?.blockReason})`)
      if (finish && finish !== 'STOP') throw new Error(`stopped early: ${finish}`)
      const parsed = schema.parse(JSON.parse(res.text))
      console.log(`Model ${res.modelVersion || model}: ${res.usageMetadata?.promptTokenCount ?? 0} in / ${res.usageMetadata?.candidatesTokenCount ?? 0} out tokens`)
      return { parsed, model: res.modelVersion || model, weak: lite.includes(model) }
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0
      if ((status === 400 || status === 403) && /key/i.test(err.message)) {
        throw new Error('Gemini API key missing or invalid — check the GEMINI_API_KEY repo secret.')
      }
      // Quota messages in full: they are the only place the real limit shows up.
      console.warn(`${model} failed (${status || 'bad output'}): ${status === 429 ? err.message : err.message.slice(0, 300)}`)
      if (status === 404 || (status === 429 && /PerDay/i.test(err.message))) {
        const u = usage()
        save({ ...u, spent: [...u.spent, model] })
      }
      lastError = err
    }
  }
  throw new ModelUnavailable(`No Gemini model answered: ${lastError?.message?.slice(0, 200) ?? 'daily quota used up'}`)
}

async function askClaude({ system, user, schema }) {
  const { default: Anthropic } = await import('@anthropic-ai/sdk')
  const { betaZodOutputFormat } = await import('@anthropic-ai/sdk/helpers/beta/zod')
  await takeRequest()
  const res = await new Anthropic().beta.messages.parse({
    model: process.env.LEARNING_MODEL || 'claude-opus-5-5',
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'high', format: betaZodOutputFormat(schema) },
    system,
    messages: [{ role: 'user', content: user }],
  })
  if (res.stop_reason === 'refusal') throw new Error(`Model declined: ${res.stop_details?.category} — ${res.stop_details?.explanation}`)
  if (res.stop_reason === 'max_tokens' || !res.parsed_output) throw new Error(`No usable output (stop_reason=${res.stop_reason})`)
  console.log(`Model ${res.model}: ${res.usage.input_tokens} in / ${res.usage.output_tokens} out tokens`)
  return { parsed: res.parsed_output, model: res.model, weak: false }
}

/**
 * Ask for JSON matching a zod schema.
 * `patient`: wait up to about 30 minutes and accept Flash-Lite as a last resort (`weak: true`).
 * `fixture`: read the answer from a file instead of a model.
 */
export async function ask({ fixture, ...request }) {
  if (fixture) return { parsed: request.schema.parse(JSON.parse(fs.readFileSync(fixture, 'utf-8'))), model: 'fixture', weak: false }
  if (process.env.GEMINI_API_KEY) return askGemini(request)
  if (process.env.ANTHROPIC_API_KEY) return askClaude(request)
  throw new Error('No model API key — set the GEMINI_API_KEY (or ANTHROPIC_API_KEY) repo secret.')
}

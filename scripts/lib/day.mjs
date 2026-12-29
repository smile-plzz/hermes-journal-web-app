/**
 * day.mjs — a journal day runs from 3 am to 3 am in Dhaka (UTC+6, no DST),
 * because late-night work belongs to the evening it started in.
 * 3 am in Dhaka is 21:00 UTC, so shifting by 3 hours lines days up with UTC dates.
 */
const SHIFT = 3 * 3600e3
const DAY = 24 * 3600e3

/** YYYY-MM-DD of the journal day a moment belongs to. */
export const journalDay = when => new Date(new Date(when).getTime() + SHIFT).toISOString().slice(0, 10)

/** The moment the journal day containing `when` ends. */
export const dayEnd = when => new Date(Date.parse(journalDay(when)) + DAY - SHIFT)

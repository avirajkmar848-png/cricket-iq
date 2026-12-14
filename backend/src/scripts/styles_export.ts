/**
 * Step A2-1 — build the style-curation sheet from the database.
 *
 *   npm run styles:export
 *
 * Writes two CSVs that are meant to be committed:
 *   prisma/metadata/bowling-styles.csv   one row per bowler, biggest workload first
 *   prisma/metadata/batting-hands.csv    one row per batter, biggest workload first
 *
 * Safe to re-run: any style / hand / notes you already filled in are read back
 * from the existing CSV and carried over, and the script prints how much of the
 * dataset your completed rows cover — so the sheet doubles as a progress meter.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

import { prisma } from '../lib/prisma.js'

const BOWLERS_CSV = resolve('prisma/metadata/bowling-styles.csv')
const BATTERS_CSV = resolve('prisma/metadata/batting-hands.csv')

/** The only values the import step will accept. Keep this list closed. */
const BOWLING_STYLES = [
  'Right-arm pace',
  'Left-arm pace',
  'Right-arm off-break',
  'Right-arm leg-break',
  'Left-arm orthodox',
  'Left-arm wrist-spin',
]

const BATTING_HANDS = ['RIGHT', 'LEFT']

// ---------- tiny CSV helpers (no dependency) ----------

function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]

    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i++
        } else {
          quoted = false
        }
      } else {
        field += ch
      }
      continue
    }

    if (ch === '"') quoted = true
    else if (ch === ',') {
      row.push(field)
      field = ''
    } else if (ch === '\n') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else if (ch !== '\r') {
      field += ch
    }
  }

  if (field !== '' || row.length > 0) {
    row.push(field)
    rows.push(row)
  }

  return rows.filter((r) => r.length > 1 || (r[0] ?? '') !== '')
}

function csvField(value: string) {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

function toCsv(rows: string[][]) {
  return rows.map((r) => r.map(csvField).join(',')).join('\r\n') + '\r\n'
}

/**
 * Read back one filled-in column from a sheet written earlier.
 * Throws instead of overwriting if the header no longer matches — a
 * renamed header must never silently erase a night of curation.
 */
function readFilled(path: string, column: string): Map<string, string> {
  const filled = new Map<string, string>()
  if (!existsSync(path)) return filled

  const rows = parseCsv(readFileSync(path, 'utf8'))
  const header = rows[0] ?? []
  const nameIdx = header.indexOf('name')
  const valueIdx = header.indexOf(column)

  if (nameIdx === -1 || valueIdx === -1) {
    throw new Error(
      `${path} has no "name"/"${column}" column — refusing to overwrite it. ` +
        `Restore the header or delete the file to start fresh.`,
    )
  }

  for (const row of rows.slice(1)) {
    const name = (row[nameIdx] ?? '').trim()
    const value = (row[valueIdx] ?? '').trim()
    if (name && value) filled.set(name, value)
  }

  return filled
}

function coverage(rows: Array<{ balls: number; done: boolean }>) {
  const total = rows.reduce((sum, r) => sum + r.balls, 0)
  const filled = rows.reduce((sum, r) => sum + (r.done ? r.balls : 0), 0)
  return {
    total,
    pct: total ? Math.round((filled / total) * 1000) / 10 : 0,
  }
}

// ---------- workbook ----------

async function main() {
  const bowlers = await prisma.$queryRaw<
    { name: string; balls: number; wickets: number }[]
  >`
    SELECT p.name,
           count(*) FILTER (WHERE d."isLegal")::int AS "balls",
           count(*) FILTER (
             WHERE d."isWicket"
               AND d."wicketKind" IS NOT NULL
               AND d."wicketKind" NOT IN (
                 'run out', 'retired out', 'retired hurt',
                 'obstructing the field', 'timed out'
               )
           )::int AS "wickets"
    FROM deliveries d
    JOIN players p ON p.id = d."bowlerId"
    GROUP BY p.name
    HAVING count(*) FILTER (WHERE d."isLegal") > 0
    ORDER BY "balls" DESC, p.name
  `

  const batters = await prisma.$queryRaw<{ name: string; balls: number }[]>`
    SELECT p.name,
           count(*) FILTER (WHERE d."isLegal")::int AS "balls"
    FROM deliveries d
    JOIN players p ON p.id = d."batterId"
    GROUP BY p.name
    HAVING count(*) FILTER (WHERE d."isLegal") > 0
    ORDER BY "balls" DESC, p.name
  `

  mkdirSync(dirname(BOWLERS_CSV), { recursive: true })
  mkdirSync(dirname(BATTERS_CSV), { recursive: true })

  // ----- bowling styles -----
  const styleBy = readFilled(BOWLERS_CSV, 'style')
  const bowlerNotes = readFilled(BOWLERS_CSV, 'notes')

  const bowlerSheet: string[][] = [['name', 'balls', 'wickets', 'style', 'notes']]
  for (const b of bowlers) {
    bowlerSheet.push([
      b.name,
      String(b.balls),
      String(b.wickets),
      styleBy.get(b.name) ?? '',
      bowlerNotes.get(b.name) ?? '',
    ])
  }
  writeFileSync(BOWLERS_CSV, toCsv(bowlerSheet), 'utf8')

  // ----- batting hands -----
  const handBy = readFilled(BATTERS_CSV, 'hand')
  const batterNotes = readFilled(BATTERS_CSV, 'notes')

  const batterSheet: string[][] = [['name', 'balls_faced', 'hand', 'notes']]
  for (const b of batters) {
    batterSheet.push([
      b.name,
      String(b.balls),
      handBy.get(b.name) ?? '',
      batterNotes.get(b.name) ?? '',
    ])
  }
  writeFileSync(BATTERS_CSV, toCsv(batterSheet), 'utf8')

  // ----- report -----
  const bowling = coverage(
    bowlers.map((b) => ({ balls: b.balls, done: styleBy.has(b.name) })),
  )
  const batting = coverage(
    batters.map((b) => ({ balls: b.balls, done: handBy.has(b.name) })),
  )

  const fmt = (n: number) => n.toLocaleString('en-IN')

  console.log(`\n${BOWLERS_CSV}`)
  console.log(
    `  bowling styles  ${styleBy.size} / ${bowlers.length} filled` +
      `   covers ${bowling.pct}% of ${fmt(bowling.total)} legal balls`,
  )

  console.log(`\n${BATTERS_CSV}`)
  console.log(
    `  batting hands   ${handBy.size} / ${batters.length} filled` +
      `   covers ${batting.pct}% of ${fmt(batting.total)} legal balls faced`,
  )

  console.log(`\nAllowed bowling styles:`)
  for (const style of BOWLING_STYLES) console.log(`  ${style}`)
  console.log(`Allowed batting hands: ${BATTING_HANDS.join(', ')}`)

  const nextUp = bowlers.filter((b) => !styleBy.has(b.name)).slice(0, 8)
  if (nextUp.length > 0) {
    console.log(`\nNext biggest unfilled bowlers:`)
    for (const b of nextUp) {
      console.log(`  ${b.name.padEnd(20)} ${String(b.balls).padStart(5)} balls`)
    }
  }

  console.log(
    `\nWork top-down. Filling the first 150 bowlers covers ~78% of all balls.\n`,
  )
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
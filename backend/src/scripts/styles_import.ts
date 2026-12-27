/**
 * A2 final step — write the curated CSVs into Postgres.
 *
 *   npm run styles:import
 *
 * Reads  prisma/metadata/bowling-styles.csv   (column "style")
 *        prisma/metadata/batting-hands.csv    (column "hand")
 *
 * - validates every value before writing anything
 * - never invents a value; blank stays UNKNOWN
 * - safe to re-run (updates by unique player name)
 */
import { existsSync, readFileSync } from 'node:fs'
import { Prisma } from '../generated/prisma/client.js'
import { resolve } from 'node:path'

import { prisma } from '../lib/prisma.js'

const BOWLERS_CSV = resolve('prisma/metadata/bowling-styles.csv')
const BATTERS_CSV = resolve('prisma/metadata/batting-hands.csv')

const STYLE_TO_TYPE: Record<string, 'PACE' | 'SPIN'> = {
  'Right-arm pace': 'PACE',
  'Left-arm pace': 'PACE',
  'Right-arm off-break': 'SPIN',
  'Right-arm leg-break': 'SPIN',
  'Left-arm orthodox': 'SPIN',
  'Left-arm wrist-spin': 'SPIN',
}

// ---------- CSV ----------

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

type Row = Record<string, string>

function readSheet(path: string, required: string[]): Row[] {
  if (!existsSync(path)) {
    throw new Error(`Missing ${path}`)
  }

  const rows = parseCsv(readFileSync(path, 'utf8'))
  const header = rows[0] ?? []

  for (const column of required) {
    if (!header.includes(column)) {
      throw new Error(`${path} has no "${column}" column`)
    }
  }

  return rows
    .slice(1)
    .map((row) =>
      Object.fromEntries(header.map((h, i) => [h, (row[i] ?? '').trim()])),
    )
}

/** "Right-handed", "Right hand Bat", "RIGHT" all mean RIGHT. */
function toHand(raw: string): 'RIGHT' | 'LEFT' | null {
  const value = raw.toUpperCase().replace(/[-_]+/g, ' ').trim()
  if (value.startsWith('RIGHT')) return 'RIGHT'
  if (value.startsWith('LEFT')) return 'LEFT'
  return null
}

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size))
  return out
}

// ---------- main ----------

async function main() {
  const players = await prisma.player.findMany({ select: { id: true, name: true } })
  const idByName = new Map(players.map((p) => [p.name, p.id]))

  const stylePlan: { id: number; style: string; type: 'PACE' | 'SPIN' }[] = []
  const handPlan: { id: number; hand: 'RIGHT' | 'LEFT' }[] = []
  const badStyles = new Set<string>()
  const badHands = new Set<string>()
  const unknownNames = new Set<string>()

  for (const row of readSheet(BOWLERS_CSV, ['name', 'style'])) {
    if (!row.style) continue

    const type = STYLE_TO_TYPE[row.style]
    if (!type) {
      badStyles.add(row.style)
      continue
    }

    const id = idByName.get(row.name)
    if (!id) {
      unknownNames.add(row.name)
      continue
    }

    stylePlan.push({ id, style: row.style, type })
  }

  for (const row of readSheet(BATTERS_CSV, ['name', 'hand'])) {
    if (!row.hand) continue

    const hand = toHand(row.hand)
    if (!hand) {
      badHands.add(row.hand)
      continue
    }

    const id = idByName.get(row.name)
    if (!id) {
      unknownNames.add(row.name)
      continue
    }

    handPlan.push({ id, hand })
  }

  // Validate everything BEFORE touching the database.
  if (badStyles.size > 0 || badHands.size > 0) {
    console.error('\nRefusing to write — value outside the vocabulary:\n')
    for (const v of badStyles) console.error(`  style: "${v}"`)
    for (const v of badHands) console.error(`  hand : "${v}"`)
    console.error('')
    process.exitCode = 1
    return
  }
    if (stylePlan.length > 0) {
    const values = Prisma.join(
      stylePlan.map(
        (item) =>
          Prisma.sql`(${item.id}::int, ${item.style}::text, ${item.type}::"BowlingType")`,
      ),
    )

    await prisma.$executeRaw(Prisma.sql`
      UPDATE players AS p
      SET "bowlingStyle" = v.style,
          "bowlingType" = v.type
      FROM (VALUES ${values}) AS v(id, style, type)
      WHERE p.id = v.id
    `)
  }

  if (handPlan.length > 0) {
    const values = Prisma.join(
      handPlan.map(
        (item) =>
          Prisma.sql`(${item.id}::int, ${item.hand}::"BattingHand")`,
      ),
    )

    await prisma.$executeRaw(Prisma.sql`
      UPDATE players AS p
      SET "battingHand" = v.hand
      FROM (VALUES ${values}) AS v(id, hand)
      WHERE p.id = v.id
    `)
  }

  const breakdown = await prisma.$queryRaw<
    { style: string; players: number; balls: number }[]
  >`
    SELECT p."bowlingStyle" AS "style",
           count(DISTINCT p.id)::int AS "players",
           count(*) FILTER (WHERE d."isLegal")::int AS "balls"
    FROM players p
    JOIN deliveries d ON d."bowlerId" = p.id
    WHERE p."bowlingStyle" IS NOT NULL
    GROUP BY 1
    ORDER BY "balls" DESC
  `

  const [totals] = await prisma.$queryRaw<{ total: number; styled: number }[]>`
    SELECT count(*) FILTER (WHERE d."isLegal")::int AS "total",
           count(*) FILTER (WHERE d."isLegal"
                              AND p."bowlingType"::text <> 'UNKNOWN')::int AS "styled"
    FROM deliveries d
    JOIN players p ON p.id = d."bowlerId"
  `

  console.log(`\nstyles written : ${stylePlan.length}`)
  console.log(`hands written  : ${handPlan.length}`)
  console.log(
    `deliveries classified : ${totals.styled.toLocaleString('en-IN')} of ` +
      `${totals.total.toLocaleString('en-IN')} ` +
      `(${((totals.styled / totals.total) * 100).toFixed(1)}%)`,
  )

  console.log('\nby style:')
  for (const row of breakdown) {
    console.log(
      `  ${row.style.padEnd(22)} ${String(row.players).padStart(3)} players ` +
        `${String(row.balls).padStart(7)} balls`,
    )
  }

  if (unknownNames.size > 0) {
    console.log(`\nWARNING — ${unknownNames.size} CSV names matched no player:`)
    for (const name of unknownNames) console.log(`  ${name}`)
  }

  console.log('')
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
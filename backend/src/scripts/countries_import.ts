/**
 * Fill players.country from the curated CSV.
 *
 *   npm run countries:import
 *
 * Reads prisma/metadata/player-countries.csv (columns "name", "country").
 * Validates every value first, updates by unique player name, and is safe
 * to re-run.
 */
import { readFileSync } from 'node:fs'
import { Prisma } from '../generated/prisma/client.js'
import { resolve } from 'node:path'

import { prisma } from '../lib/prisma.js'

const CSV_PATH = resolve('prisma/metadata/player-countries.csv')

const COUNTRIES = new Set([
  'India',
  'Australia',
  'South Africa',
  'New Zealand',
  'England',
  'Sri Lanka',
  'West Indies',
  'Pakistan',
  'Afghanistan',
  'Bangladesh',
  'Zimbabwe',
  'Ireland',
  'Nepal',
  'Netherlands',
])

function parseCsv(text: string): { name: string; country: string }[] {
  const lines = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((line) => line.trim() !== '')

  const header = lines[0]?.split(',').map((h) => h.trim()) ?? []
  const iName = header.indexOf('name')
  const iCountry = header.indexOf('country')

  if (iName === -1 || iCountry === -1) {
    throw new Error(`${CSV_PATH} must have "name" and "country" columns`)
  }

  return lines.slice(1).map((line) => {
    const cols = line.split(',')
    return {
      name: (cols[iName] ?? '').trim(),
      country: (cols[iCountry] ?? '').trim(),
    }
  })
}

async function main() {
  const rows = parseCsv(readFileSync(CSV_PATH, 'utf8'))

  // Validate everything BEFORE touching the database.
  const bad = rows.filter((row) => !COUNTRIES.has(row.country))
  if (bad.length > 0) {
    console.error('Refusing to write — unknown country value(s):')
    for (const row of bad) console.error(`  ${row.name}: "${row.country}"`)
    process.exitCode = 1
    return
  }

  const players = await prisma.player.findMany({ select: { id: true, name: true } })
  const idByName = new Map(players.map((p) => [p.name, p.id]))

  const plan: { id: number; country: string }[] = []
  const unknownNames: string[] = []

  for (const row of rows) {
    const id = idByName.get(row.name)
    if (!id) {
      unknownNames.push(row.name)
      continue
    }
    plan.push({ id, country: row.country })
  }
    if (plan.length > 0) {
    const values = Prisma.join(
      plan.map(
        (item) => Prisma.sql`(${item.id}::int, ${item.country}::text)`,
      ),
    )

    await prisma.$executeRaw(Prisma.sql`
      UPDATE players AS p
      SET country = v.country
      FROM (VALUES ${values}) AS v(id, country)
      WHERE p.id = v.id
    `)
  }
  const filled = await prisma.player.count({ where: { country: { not: null } } })

  console.log(`countries written   : ${plan.length}`)
  console.log(`players with country: ${filled} of ${players.length}`)

  if (unknownNames.length > 0) {
    console.log(`\nWARNING — ${unknownNames.length} CSV names matched no player:`)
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
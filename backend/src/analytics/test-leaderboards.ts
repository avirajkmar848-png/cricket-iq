import { prisma } from '../lib/prisma.js'
import { getBattingLeaderboard, getBowlingLeaderboard } from './leaderboards.js'

function compact(rows: { rank: number; name: string; value: number; stats: { balls: number } }[]) {
  return rows.map((r) => `#${r.rank} ${r.name} — ${r.value} (${r.stats.balls} balls)`)
}

async function main() {
  console.log('Top run scorers:')
  console.log(compact(await getBattingLeaderboard('runs', {}, { limit: 5 })))

  console.log('Top strike rates (300+ balls):')
  console.log(compact(await getBattingLeaderboard('sr', {}, { limit: 5 })))

  console.log('Top averages (100+ balls, 15+ outs):')
  console.log(compact(await getBattingLeaderboard('avg', {}, { limit: 5 })))

  console.log('Top six hitters:')
  console.log(compact(await getBattingLeaderboard('sixes', {}, { limit: 5 })))

  console.log('Top wicket takers:')
  console.log(compact(await getBowlingLeaderboard('wickets', {}, { limit: 5 })))

  console.log('Best economy (300+ balls):')
  console.log(compact(await getBowlingLeaderboard('economy', {}, { limit: 5 })))

  console.log('Top run scorers, 2024:')
  console.log(compact(await getBattingLeaderboard('runs', { season: 2024 }, { limit: 5 })))
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

import { prisma } from '../lib/prisma.js'
import {
  getBatterVsBowlers,
  getBowlerVsBatters,
  getHeadToHead,
} from './matchups.js'

async function main() {
  console.log(
    'Kohli vs bowlers (min 60 legal balls):',
    await getBatterVsBowlers('V Kohli', {}, { minBalls: 60, limit: 5 }),
  )
  console.log(
    'Chahal vs batters (min 40 legal balls):',
    await getBowlerVsBatters('YS Chahal', {}, { minBalls: 40, limit: 5 }),
  )
  console.log('Kohli vs Narine:', await getHeadToHead('V Kohli', 'SP Narine'))
  console.log('Kohli vs Chahal:', await getHeadToHead('V Kohli', 'YS Chahal'))
  console.log(
    'Kohli vs Narine in 2016:',
    await getHeadToHead('V Kohli', 'SP Narine', { season: 2016 }),
  )
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

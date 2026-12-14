import { prisma } from '../lib/prisma.js'
import {
  getBattingByPhase,
  getBattingByOpponent,
  getBattingByVenue,
  getBattingByBowlingType,
  getBowlingByPhase,
  getBowlingByOpponent,
  getBowlingByVenue,
  getBowlingByBowlingType,
} from './splits.js'

function top<T>(rows: T[], n = 5) {
  return rows.slice(0, n)
}

async function main() {
  console.log('Kohli phase:', top(await getBattingByPhase('V Kohli')))
  console.log('Kohli opponents:', top(await getBattingByOpponent('V Kohli')))
  console.log('Kohli venues:', top(await getBattingByVenue('V Kohli')))
  console.log('Kohli bowling types:', await getBattingByBowlingType('V Kohli'))

  console.log('Chahal phase:', top(await getBowlingByPhase('YS Chahal')))
  console.log('Chahal opponents:', top(await getBowlingByOpponent('YS Chahal')))
  console.log('Chahal venues:', top(await getBowlingByVenue('YS Chahal')))
  console.log('Chahal bowling types:', await getBowlingByBowlingType('YS Chahal'))
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
import { prisma } from '../lib/prisma.js'
import { getBowlingStats } from './metrics.js'

async function main() {
  const stats = await getBowlingStats('YS Chahal')
  console.log(stats)
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
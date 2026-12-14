import { prisma } from '../lib/prisma.js'
import { getBattingStats } from './metrics.js'

async function main() {
  const stats = await getBattingStats('V Kohli')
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
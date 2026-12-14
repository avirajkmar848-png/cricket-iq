import { prisma } from '../lib/prisma.js'
import { compareBatting, compareBowling } from './comparison.js'

async function main() {
  console.log('Kohli vs Rohit (batting, all-time):', await compareBatting('V Kohli', 'RG Sharma'))
  console.log('Chahal vs Narine (bowling, all-time):', await compareBowling('YS Chahal', 'SP Narine'))
  console.log('Kohli vs Rohit (batting, 2024):', await compareBatting('V Kohli', 'RG Sharma', { season: 2024 }))
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

import { prisma } from '../lib/prisma.js'
import { getBattingStats, getBowlingStats } from './metrics.js'

async function main() {
  console.log('Kohli all:', await getBattingStats('V Kohli'))
  console.log('Kohli 2016:', await getBattingStats('V Kohli', { season: 2016 }))
  console.log('Kohli death:', await getBattingStats('V Kohli', { phase: 'DEATH' }))
  console.log('Kohli vs MI:', await getBattingStats('V Kohli', { opponent: 'Mumbai Indians' }))
  console.log(
    'Kohli at Chinnaswamy:',
    await getBattingStats('V Kohli', { venue: 'M Chinnaswamy Stadium, Bangalore' }),
  )
  console.log('Chahal 2024:', await getBowlingStats('YS Chahal', { season: 2024 }))
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
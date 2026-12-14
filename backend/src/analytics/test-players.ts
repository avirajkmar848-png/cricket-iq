import { prisma } from '../lib/prisma.js'
import { getPlayer, searchPlayers } from './players.js'

async function main() {
  console.log('search "kohl":', await searchPlayers('kohl'))
  console.log('search "narine":', await searchPlayers('narine'))
  console.log('search "dhoni":', await searchPlayers('dhoni'))
  console.log('search "sharma":', await searchPlayers('sharma', 5))
  console.log('search "zzz":', await searchPlayers('zzz'))
  console.log('search "k" (too short):', await searchPlayers('k'))
  console.log('getPlayer V Kohli:', await getPlayer('V Kohli'))
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
import { prisma } from '../lib/prisma.js'
import { PLAYER_FIELDS } from './stats_service.js'

export async function listSeasons() {
  const rows = await prisma.match.groupBy({
    by: ['season'],
    _count: { _all: true },
    orderBy: { season: 'asc' },
  })

  return rows.map((row) => ({
    season: row.season,
    matches: row._count._all,
  }))
}

export async function listTeams() {
  return prisma.team.findMany({
    select: { id: true, name: true, shortName: true },
    orderBy: { name: 'asc' },
  })
}

export async function listVenues() {
  return prisma.venue.findMany({
    select: { id: true, name: true, city: true },
    orderBy: { name: 'asc' },
  })
}

export async function listPlayers(options: {
  page: number
  pageSize: number
  q?: string
}) {
  const check = options.q
    ? { name: { contains: options.q, mode: 'insensitive' as const } }
    : undefined

  const [total, data] = await Promise.all([
    prisma.player.count({ where:check }),
    prisma.player.findMany({
      where:check,
      select: PLAYER_FIELDS,
      orderBy: { name: 'asc' },
      skip: (options.page - 1) * options.pageSize,
      take: options.pageSize,
    }),
  ])

  return {
    page: options.page,
    pageSize: options.pageSize,
    total,
    totalPages: Math.ceil(total / options.pageSize),
    data,
  }
}

export async function getOverview() {
  const [matches, deliveries, players, teams, venues, seasonRows] =
    await Promise.all([
      prisma.match.count(),
      prisma.delivery.count(),
      prisma.player.count(),
      prisma.team.count(),
      prisma.venue.count(),
      prisma.match.groupBy({
        by: ['season'],
        _count: { _all: true },
        orderBy: { season: 'asc' },
      }),
    ])

  return {
    matches,
    deliveries,
    players,
    teams,
    venues,
    seasons: seasonRows.length,
    firstSeason: seasonRows[0]?.season ?? null,
    lastSeason: seasonRows[seasonRows.length - 1]?.season ?? null,
  }
}
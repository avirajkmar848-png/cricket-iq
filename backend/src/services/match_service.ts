import { getMatchDetail, listMatches } from '../analytics/matches.js'

export function listMatchSummaries(options: {
  season?: number
  teamId?: number
  page: number
  pageSize: number
}) {
  return listMatches(options)
}

export function getMatchById(id: number) {
  return getMatchDetail(id)
}
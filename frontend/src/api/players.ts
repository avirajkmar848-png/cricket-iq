import { api } from './client'
import { toQuery } from '../lib/query'
import type {
    PlayerListResponse,
  PlayerProfileResponse,
  SearchResponse,
} from './types'

export const getPlayerProfile = (
  id: number,
  params: { season?: number | null } = {},
) => api.get<PlayerProfileResponse>(`/players/${id}/profile${toQuery(params)}`)

export const searchPlayers = (q: string, limit = 8) =>
  api.get<SearchResponse>(`/players/search${toQuery({ q, limit })}`)

export const browsePlayers = (
  params: { page?: number; pageSize?: number; q?: string } = {},
) =>
  api.get<PlayerListResponse>(`/players/browse${toQuery(params)}`)
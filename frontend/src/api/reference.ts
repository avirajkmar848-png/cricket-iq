import { api } from './client'
import type {
  ListResponse,
  OverviewResponse,
  SeasonSummary,
  TeamSummary,
  VenueSummary,
} from './types'

export const getSeasons = () =>
  api.get<ListResponse<SeasonSummary>>('/reference/seasons')

export const getTeams = () =>
  api.get<ListResponse<TeamSummary>>('/reference/teams')

export const getVenues = () =>
  api.get<ListResponse<VenueSummary>>('/reference/venues')

export const getOverview = () =>
  api.get<OverviewResponse>('/reference/overview')
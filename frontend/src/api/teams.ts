import { api } from './client'
import type { TeamListResponse, TeamProfileResponse } from './types'

export const getTeams = () => api.get<TeamListResponse>('/teams')

export const getTeamProfile = (id: number) =>
  api.get<TeamProfileResponse>(`/teams/${id}`)
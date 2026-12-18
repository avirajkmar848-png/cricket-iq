import { api } from './client'
import type { SeasonsResponse } from './types'

export const getSeasons = () => api.get<SeasonsResponse>('/seasons')
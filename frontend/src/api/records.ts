import { api } from './client'
import type { RecordsResponse } from './types'

export const getRecords = (limit = 5) =>
  api.get<RecordsResponse>(`/records?limit=${limit}`)
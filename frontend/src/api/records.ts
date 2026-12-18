import { api } from './client'
import type { RecordsResponse } from './types'

export const getRecords = () => api.get<RecordsResponse>('/records')
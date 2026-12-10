import { api } from './client.js'

// The headline numbers and the history charts for a range: '1m' | '6m' | '12m' | 'all'
export const getReportSummary = (range = '12m', options) => api(`/reports/summary?range=${range}`, options)

// Meals needed for the next events, against the portions planned
export const getNextEvents = (limit = 8, options) => api(`/reports/next-events?limit=${limit}`, options)

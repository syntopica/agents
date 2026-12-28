export interface DatabaseIntegrity {
  path: string
  status: 'ok' | 'corrupt' | 'missing' | 'locked' | 'unreadable' | 'unchecked'
  summary: string
}

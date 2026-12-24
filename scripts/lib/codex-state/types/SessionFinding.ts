export interface SessionFinding {
  path: string
  status: 'ok' | 'malformed' | 'unread'
  sessionId?: string
  summary: string
}

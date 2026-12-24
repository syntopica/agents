import type { McpChange } from './types/McpChange'

export const toMcpChangeMessage = ({ operation, name, target }: McpChange) =>
  `${operation} ${name} on ${target}`

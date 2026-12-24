export interface WriteJsonServersInput {
  path: string
  servers: Record<string, unknown>
  ownedNames: string[]
}

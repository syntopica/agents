import { parseTomlScalar } from './parseTomlScalar'

/**
 * Where a server is reached: the origin of its URL, or a local command. A URL
 * that cannot be read gives nothing, so it is never the same as another one.
 */
export const codexServerEndpoint = (
  server: Record<string, string> = {},
): string | undefined => {
  if (server['url'] === undefined) return 'command'

  const url = parseTomlScalar(server['url'])
  return URL.canParse(url) ? new URL(url).origin : undefined
}

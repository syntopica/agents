/**
 * Keys that belong to one endpoint. Codex refuses some of them when a server
 * changes between a command and a URL, and the others would send its sign-in
 * to another host.
 */
export const CODEX_ENDPOINT_KEYS = [
  'cwd',
  'env_vars',
  'bearer_token_env_var',
  'http_headers_helper',
  'oauth',
  'oauth_resource',
  'scopes',
]

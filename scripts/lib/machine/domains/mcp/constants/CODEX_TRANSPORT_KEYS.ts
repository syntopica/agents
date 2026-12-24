/** Keys that Codex refuses, or that mean nothing, once a server changes between a command and a URL. */
export const CODEX_TRANSPORT_KEYS = [
  'cwd',
  'env_vars',
  'bearer_token_env_var',
  'http_headers_helper',
  'oauth',
  'oauth_resource',
  'scopes',
]

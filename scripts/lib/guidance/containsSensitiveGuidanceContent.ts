export const containsSensitiveGuidanceContent = (value: string): boolean => {
  // The product name ends in a credential label: "outside 1Password: a key" is prose.
  const lower = value.toLowerCase().replaceAll('1password', '')
  const searchable = value.replaceAll('\\"', '"')
  return (
    (value.includes('-----BEGIN ') && value.includes('PRIVATE KEY-----')) ||
    /\bsk-[A-Za-z0-9_-]{12,}/u.test(value) ||
    /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/u.test(
      value,
    ) ||
    /\bBearer\s+[\w.~-]{12,}/iu.test(value) ||
    /["'](?:access_token|id_token|refresh_token|api[_-]?key|token|secret|password|authorization)["']\s*:\s*["'][^"']{8,}["']/iu.test(
      searchable,
    ) ||
    ['api_key', 'api-key', 'token', 'secret', 'password'].some(
      (label) => lower.includes(`${label}=`) || lower.includes(`${label}:`),
    ) ||
    // "That request is the authorization: say so" is prose; a header carries a scheme or a token.
    /authorization\s*[:=]\s*(?:(?:basic|bearer|digest|token|apikey)\s+\S|(?=\S*\d)\S{8,})/u.test(
      lower,
    ) ||
    value
      .split('\n')
      .some(
        (line) =>
          line.trimStart().startsWith('{"type":"session_meta"') ||
          line.trimStart().startsWith('{"type":"event_msg"'),
      )
  )
}

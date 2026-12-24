import { toMarketplaceArgument } from './toMarketplaceArgument'

/** A password in any URL, or any user in an http one, where it is a token. */
export const hasUrlCredentials = (source: string): boolean => {
  // A `git:` or `url:` prefix would hide the address from the URL parser.
  const address = toMarketplaceArgument(source)
  if (!URL.canParse(address)) return false

  const { protocol, username, password } = new URL(address)
  return password !== '' || (protocol.startsWith('http') && username !== '')
}

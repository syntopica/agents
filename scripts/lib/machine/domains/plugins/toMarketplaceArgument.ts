/**
 * Turns a captured source, such as `github:owner/repo`, into the form that
 * `claude plugin marketplace add` takes. A plain URL is left as it is.
 */
export const toMarketplaceArgument = (source: string): string =>
  source.replace(/^(?:github|git|url|directory|file):(?!\/\/)/u, '')

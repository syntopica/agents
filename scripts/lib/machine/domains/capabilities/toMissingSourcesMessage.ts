export const toMissingSourcesMessage = (missing: string[]): string =>
  `nothing was linked, the build output is missing: ${missing.join(', ')}. Run \`pnpm run build\` first.`

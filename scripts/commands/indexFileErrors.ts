import type { VerifyIndexOnlyOutputOptions } from './types/VerifyIndexOnlyOutputOptions'
import { verifyIndexOnlyOutput } from './verifyIndexOnlyOutput'

/** Why one generated index file cannot be used; a missing file is one reason. */
export const indexFileErrors = (
  content: string | null,
  options: VerifyIndexOnlyOutputOptions,
): string[] =>
  content === null
    ? ['The file is missing (run pnpm rules:compile first)']
    : verifyIndexOnlyOutput(content, options).errors

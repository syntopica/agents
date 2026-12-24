import { toTomlTokens } from './toTomlTokens'
import { unquoteTomlString } from './unquoteTomlString'

/** A single TOML value as text, without its quotes or a trailing comment. */
export const parseTomlScalar = (raw: string): string =>
  unquoteTomlString(toTomlTokens(raw)[0] ?? '')

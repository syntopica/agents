import { toTomlTokens } from './toTomlTokens'
import { unquoteTomlString } from './unquoteTomlString'

export const parseTomlArray = (raw: string): string[] =>
  toTomlTokens(raw).map((token) => unquoteTomlString(token))

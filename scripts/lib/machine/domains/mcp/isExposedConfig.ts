import { resolveWriteTarget } from '../../files/resolveWriteTarget'
import type { RenderedTarget } from './types/RenderedTarget'

/** Codex expands no variables, so its servers are written with their secrets. */
export const isExposedConfig = async (
  path: string,
  { toml }: RenderedTarget,
): Promise<boolean> =>
  toml !== undefined &&
  toml !== '' &&
  ((await resolveWriteTarget(path)).mode & 0o077) !== 0

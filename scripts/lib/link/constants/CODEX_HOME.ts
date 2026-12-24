import { resolveCodexHome } from '../../codex-state/resolveCodexHome'
import { HOME } from './HOME'

export const CODEX_HOME = resolveCodexHome(process.env, HOME)

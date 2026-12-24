import path from 'node:path'
import { DIST_DIR } from '../../constants/DIST_DIR'

export const COMPILE_RULES_PATHS = {
  SOURCE_DIR: path.join(process.cwd(), 'src', 'rules'),
  CURSOR_DIR: path.join(DIST_DIR, 'global', '.cursor', 'rules'),
  CLAUDE_RULES_DIR: path.join(DIST_DIR, 'global', '.claude', 'rules'),
  ANTIGRAVITY_DIR: path.join(DIST_DIR, 'global', '.agent', 'rules'),
  WINDSURF_DIR: path.join(DIST_DIR, 'global', '.windsurf', 'rules'),
  CODEX_RULES_DIR: path.join(DIST_DIR, 'global', 'codex', 'rules'),
  CODEX_DEFAULT_RULES_PATH: path.join(
    DIST_DIR,
    'global',
    'codex',
    'rules',
    'default.rules',
  ),
  CLAUDE_PATH: path.join(DIST_DIR, 'markdown', 'CLAUDE.md'),
  AGENTS_PATH: path.join(DIST_DIR, 'markdown', 'AGENTS.md'),
  GEMINI_PATH: path.join(DIST_DIR, 'markdown', 'GEMINI.md'),
  WINDSURF_PATH: path.join(DIST_DIR, 'markdown', 'WINDSURF.md'),
  ALL_RULES_PATH: path.join(DIST_DIR, 'markdown', 'ALL_RULES.md'),
} as const

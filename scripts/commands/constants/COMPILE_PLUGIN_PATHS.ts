import path from 'node:path'
import { DIST_DIR } from '../../constants/DIST_DIR'

export const COMPILE_PLUGIN_PATHS = {
  CLAUDE_PLUGIN_ROOT: path.join(DIST_DIR, 'plugins', 'claude'),
  CLAUDE_PLUGIN_MANIFEST_DIR: path.join(
    DIST_DIR,
    'plugins',
    'claude',
    '.claude-plugin',
  ),
  CLAUDE_PLUGIN_MANIFEST_PATH: path.join(
    DIST_DIR,
    'plugins',
    'claude',
    '.claude-plugin',
    'plugin.json',
  ),
  CLAUDE_PLUGIN_MARKETPLACE_PATH: path.join(
    DIST_DIR,
    'plugins',
    'claude',
    '.claude-plugin',
    'marketplace.json',
  ),
  CLAUDE_PLUGIN_SKILLS_DIR: path.join(DIST_DIR, 'plugins', 'claude', 'skills'),
  CLAUDE_PLUGIN_AGENTS_DIR: path.join(DIST_DIR, 'plugins', 'claude', 'agents'),
  CLAUDE_PLUGIN_HOOKS_DIR: path.join(DIST_DIR, 'plugins', 'claude', 'hooks'),
  CLAUDE_PLUGIN_RULES_DIR: path.join(DIST_DIR, 'plugins', 'claude', 'rules'),
  PACKAGE_JSON_PATH: path.join(process.cwd(), 'package.json'),
} as const

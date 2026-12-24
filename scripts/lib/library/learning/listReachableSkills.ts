import { join } from 'node:path'
import { CLAUDE_HOME } from '../../link/constants/CLAUDE_HOME'
import { CODEX_HOME } from '../../link/constants/CODEX_HOME'
import { IDE_REGISTRY } from '../../link/constants/IDE_REGISTRY'
import type { SkillTarget } from '../types/SkillTarget'
import { listClaudePluginRoots } from './listClaudePluginRoots'
import { listCodexPluginRoots } from './listCodexPluginRoots'
import { listSkillNames } from './listSkillNames'
import type { PluginRoot } from './types/PluginRoot'

/**
 * The skills a client can load on this machine, read from where they are
 * installed: its skill directory and the plugins it has enabled. A plugin skill
 * goes by `plugin:skill`, which is how a router directive names it.
 */
export const listReachableSkills = async (
  target: SkillTarget,
  home: string,
): Promise<Set<string>> => {
  const plugins: PluginRoot[] = []
  if (target === 'claude')
    plugins.push(...(await listClaudePluginRoots(CLAUDE_HOME)))
  if (target === 'codex')
    plugins.push(...(await listCodexPluginRoots(CODEX_HOME)))
  const linked = await listSkillNames(
    IDE_REGISTRY.find(({ id }) => id === target)?.skillsDir ??
      join(home, '.agents', 'skills'),
  )
  const provided = await Promise.all(
    plugins.map(async ({ name, root }) =>
      (await listSkillNames(join(root, 'skills'))).map(
        (skill) => `${name}:${skill}`,
      ),
    ),
  )
  return new Set(
    // A skill linked as `bundle:skill` also answers to its own name.
    [...linked, ...provided.flat()].flatMap((name) => [
      name,
      name.slice(name.indexOf(':') + 1),
    ]),
  )
}

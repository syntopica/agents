import path from 'node:path'
import { CODEX_AGENTS_DIST_DIR } from '../constants/CODEX_AGENTS_DIST_DIR'
import { DIST_SKILLS_ANTIGRAVITY_DIR } from '../constants/DIST_SKILLS_ANTIGRAVITY_DIR'
import { SKILL_SOURCE_DIRS } from '../constants/SKILL_SOURCE_DIRS'
import { SRC_AGENTS_DIR } from '../constants/SRC_AGENTS_DIR'
import { CANONICAL_SKILLS_DIR } from '../lib/link/constants/CANONICAL_SKILLS_DIR'
import { CANONICAL_SKILLS_PORTABLE_DIR } from '../lib/link/constants/CANONICAL_SKILLS_PORTABLE_DIR'
import { CLAUDE_HOME } from '../lib/link/constants/CLAUDE_HOME'
import { CODEX_HOME } from '../lib/link/constants/CODEX_HOME'
import { IDE_REGISTRY } from '../lib/link/constants/IDE_REGISTRY'
import { assertCodexSkillTrimApplies } from '../lib/link/operations/assertCodexSkillTrimApplies'
import { findSkillsMissingFromDist } from '../lib/link/operations/findSkillsMissingFromDist'
import { findSkillsStaleInDist } from '../lib/link/operations/findSkillsStaleInDist'
import { linkAgentsToClaude } from '../lib/link/operations/linkAgentsToClaude'
import { linkAgentsToCodex } from '../lib/link/operations/linkAgentsToCodex'
import { removeDanglingNamespaceLinks } from '../lib/link/operations/removeDanglingNamespaceLinks'
import { writeCodexSkillTrim } from '../lib/link/operations/writeCodexSkillTrim'
import { SKILLS_DIST_DIR } from './constants/SKILLS_DIST_DIR'
import { SKILLS_PORTABLE_DIST_DIR } from './constants/SKILLS_PORTABLE_DIST_DIR'
import { collectSkillNames } from './processors/collectSkillNames'
import { populateCanonicalSkillsDir } from './processors/populateCanonicalSkillsDir'
import { processTarget } from './processors/processTarget'

export const main = async () => {
  const claudeSkillNames = await collectSkillNames(SKILLS_DIST_DIR)
  const portableSkillNames = await collectSkillNames(SKILLS_PORTABLE_DIST_DIR)
  const antigravitySkillNames = await collectSkillNames(
    DIST_SKILLS_ANTIGRAVITY_DIR,
  )
  const skillNamesByBundle = {
    antigravity: antigravitySkillNames,
    claude: claudeSkillNames,
    portable: portableSkillNames,
  }
  if (Object.values(skillNamesByBundle).some((names) => names.length === 0)) {
    throw new Error(
      'nothing was linked, dist/skills, dist/skills-portable or dist/skills-antigravity holds no skills. Run `pnpm run skills:compile` first.',
    )
  }
  const notCompiled = await findSkillsMissingFromDist(
    SKILL_SOURCE_DIRS,
    SKILLS_DIST_DIR,
  )
  if (notCompiled.length > 0) {
    throw new Error(
      `dist/skills is stale: it lacks source skills that linking would unlink (${notCompiled.join(', ')}). Run \`pnpm run skills:compile\` first.`,
    )
  }
  const outdated = await findSkillsStaleInDist(
    SKILL_SOURCE_DIRS,
    SKILLS_DIST_DIR,
  )
  if (outdated.length > 0) {
    throw new Error(
      `dist/skills is stale: its copy of ${outdated.join(', ')} no longer matches the source, so linking would ship the old text. Run \`pnpm run skills:compile\` first.`,
    )
  }

  await assertCodexSkillTrimApplies()

  await populateCanonicalSkillsDir({
    source: SKILLS_DIST_DIR,
    target: CANONICAL_SKILLS_DIR,
    skillNames: claudeSkillNames,
  })
  await populateCanonicalSkillsDir({
    source: SKILLS_PORTABLE_DIST_DIR,
    target: CANONICAL_SKILLS_PORTABLE_DIR,
    skillNames: portableSkillNames,
  })

  let linked = 0
  let skipped = 0

  for (const target of IDE_REGISTRY) {
    const wasLinked = await processTarget(
      target,
      skillNamesByBundle[target.skillsBundle ?? 'portable'],
    )
    if (wasLinked) {
      linked++
    } else {
      skipped++
    }
  }

  const linkedAgents = await linkAgentsToClaude({
    srcAgentsDir: SRC_AGENTS_DIR,
    targetAgentsDir: path.join(CLAUDE_HOME, 'agents'),
  })
  if (linkedAgents.length > 0) {
    console.log(
      `+ claude: ${String(linkedAgents.length)} subagents linked into ~/.claude/agents/`,
    )
  }

  const linkedCodexAgents = await linkAgentsToCodex({
    compiledAgentsDir: CODEX_AGENTS_DIST_DIR,
    targetAgentsDir: path.join(CODEX_HOME, 'agents'),
  })
  if (linkedCodexAgents.length > 0) {
    console.log(
      `+ codex: ${String(linkedCodexAgents.length)} custom agents linked into ~/.codex/agents/`,
    )
  }

  const unlinked = await removeDanglingNamespaceLinks(
    path.join(CLAUDE_HOME, 'skills'),
    CANONICAL_SKILLS_DIR,
  )
  if (unlinked.length > 0) {
    console.log(
      `- claude: removed links to retired skills (${unlinked.join(', ')})`,
    )
  }

  const trim = await writeCodexSkillTrim()
  if (trim.written) {
    console.log(
      `+ codex: ${String(trim.disabled)} non-curated skills disabled in ~/.codex/config.toml`,
    )
  }

  console.log(
    `\nDone: ${String(claudeSkillNames.length)} skills -> canonical product directories + ${String(linked)} IDE targets` +
      (skipped > 0 ? ` (${String(skipped)} skipped)` : ''),
  )
}
